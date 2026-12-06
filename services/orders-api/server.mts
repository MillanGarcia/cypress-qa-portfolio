/**
 * Minimal orders REST API backed by PostgreSQL. It exists only as a system under test
 * for the database verification specs (cypress/e2e/db): the tests call this API and then
 * check with SQL what it really wrote.
 *
 * Run: node services/orders-api/server.mts   (Node 22.18+ runs TypeScript directly)
 * Env: DB_URL (default: local docker-compose database), PORT (default 3000)
 *
 *   GET    /health
 *   POST   /orders       { customerEmail, items: [{ sku, quantity }] } -> 201 { id, status, total }
 *   GET    /orders/:id
 *   DELETE /orders/:id   -> 204
 */
import http from 'node:http';
import { readFileSync } from 'node:fs';
import pg from 'pg';

const DB_URL = process.env.DB_URL ?? 'postgres://qa:qa_local_only@localhost:5432/orders';
const PORT = Number(process.env.PORT ?? 3000);
const MAX_QUANTITY = 99;

const pool = new pg.Pool({ connectionString: DB_URL });

interface OrderRequest {
  customerEmail?: unknown;
  items?: { sku?: unknown; quantity?: unknown }[];
}

// Written without TypeScript parameter properties, which Node's type stripping does not support
class HttpError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function validate(body: OrderRequest): { customerEmail: string; items: { sku: string; quantity: number }[] } {
  if (typeof body.customerEmail !== 'string' || !body.customerEmail.includes('@')) {
    throw new HttpError(400, 'customerEmail must be a valid email');
  }
  if (!Array.isArray(body.items) || body.items.length === 0) {
    throw new HttpError(400, 'items must be a non-empty array');
  }
  const items = body.items.map(({ sku, quantity }) => {
    if (typeof sku !== 'string') throw new HttpError(400, 'sku must be a string');
    if (!Number.isInteger(quantity) || (quantity as number) < 1 || (quantity as number) > MAX_QUANTITY) {
      throw new HttpError(400, `quantity must be an integer between 1 and ${MAX_QUANTITY}`);
    }
    return { sku, quantity: quantity as number };
  });
  return { customerEmail: body.customerEmail, items };
}

/** Creates the order and its items in one transaction: either everything is stored or nothing. */
async function createOrder(body: OrderRequest) {
  const { customerEmail, items } = validate(body);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const order = await client.query<{ id: number }>(
      'INSERT INTO orders (customer_email) VALUES ($1) RETURNING id',
      [customerEmail]
    );
    const orderId = order.rows[0].id;

    for (const { sku, quantity } of items) {
      // The price always comes from the catalogue, never from the client
      const product = await client.query<{ price: string }>('SELECT price FROM products WHERE sku = $1', [sku]);
      if (product.rowCount === 0) throw new HttpError(422, `unknown sku: ${sku}`);
      await client.query(
        'INSERT INTO order_items (order_id, sku, quantity, unit_price) VALUES ($1, $2, $3, $4)',
        [orderId, sku, quantity, product.rows[0].price]
      );
    }

    const result = await client.query<{ id: number; status: string; total: string }>(
      `UPDATE orders
          SET total = (SELECT SUM(quantity * unit_price) FROM order_items WHERE order_id = $1)
        WHERE id = $1
        RETURNING id, status, total`,
      [orderId]
    );
    await client.query('COMMIT');
    const row = result.rows[0];
    return { id: row.id, status: row.status, total: Number(row.total) };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

async function getOrder(id: number) {
  const order = await pool.query('SELECT id, customer_email, status, total FROM orders WHERE id = $1', [id]);
  if (order.rowCount === 0) throw new HttpError(404, 'order not found');
  const items = await pool.query('SELECT sku, quantity, unit_price FROM order_items WHERE order_id = $1 ORDER BY sku', [id]);
  const { customer_email, status, total } = order.rows[0];
  return {
    id,
    customerEmail: customer_email,
    status,
    total: Number(total),
    items: items.rows.map((i) => ({ sku: i.sku, quantity: i.quantity, unitPrice: Number(i.unit_price) })),
  };
}

async function deleteOrder(id: number) {
  const result = await pool.query('DELETE FROM orders WHERE id = $1', [id]);
  if (result.rowCount === 0) throw new HttpError(404, 'order not found');
}

function readJson(req: http.IncomingMessage): Promise<OrderRequest> {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => (data += chunk));
    req.on('end', () => {
      try {
        resolve(JSON.parse(data || '{}'));
      } catch {
        reject(new HttpError(400, 'body must be valid JSON'));
      }
    });
  });
}

const server = http.createServer(async (req, res) => {
  const send = (status: number, body?: unknown) => {
    res.writeHead(status, { 'Content-Type': 'application/json' });
    res.end(body === undefined ? undefined : JSON.stringify(body));
  };
  try {
    const url = new URL(req.url ?? '/', 'http://localhost');
    const idMatch = url.pathname.match(/^\/orders\/(\d+)$/);

    if (req.method === 'GET' && url.pathname === '/health') return send(200, { status: 'ok' });
    if (req.method === 'POST' && url.pathname === '/orders') return send(201, await createOrder(await readJson(req)));
    if (req.method === 'GET' && idMatch) return send(200, await getOrder(Number(idMatch[1])));
    if (req.method === 'DELETE' && idMatch) {
      await deleteOrder(Number(idMatch[1]));
      return send(204);
    }
    send(404, { error: 'not found' });
  } catch (error) {
    if (error instanceof HttpError) return send(error.status, { error: error.message });
    console.error(error);
    send(500, { error: 'internal error' });
  }
});

await pool.query(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'));
server.listen(PORT, () => console.log(`orders-api listening on http://localhost:${PORT}`));
