// Database verification: create data through the orders REST API, then check with SQL
// what was really stored. The API response alone can hide bugs (a wrong total that is
// computed correctly in the response but stored wrongly, half-written orders, orphan rows).
//
// Needs PostgreSQL and the orders API (services/orders-api): docker compose, or the CI
// "database" job. Excluded from the default run; enable with --expose dbTests=true.
describe('Database - orders are stored correctly', () => {
  const ordersUrl = () => `${Cypress.expose('ordersApiUrl')}/orders`;
  // Every order created by this run uses this email, so clean-up only touches our own data
  const email = `cypress+${Date.now()}@example.test`;

  interface OrderRow {
    id: number;
    customer_email: string;
    status: string;
    total: string; // NUMERIC columns come back as strings, to avoid floating-point rounding
  }
  interface ItemRow {
    sku: string;
    quantity: number;
    unit_price: string;
  }

  const createOrder = (items: { sku: string; quantity: number; unitPrice?: number }[]) =>
    cy.request<{ id: number; status: string; total: number; error?: string }>({
      method: 'POST',
      url: ordersUrl(),
      body: { customerEmail: email, items },
      failOnStatusCode: false,
    });

  const countOrders = () =>
    cy.sql<{ count: string }>('SELECT COUNT(*) AS count FROM orders WHERE customer_email = $1', [email]).then(
      (rows) => Number(rows[0].count)
    );

  afterEach(() => {
    // order_items rows are removed by ON DELETE CASCADE
    cy.sql('DELETE FROM orders WHERE customer_email = $1', [email]);
  });

  it('stores the order and its items exactly as the API reports them', () => {
    createOrder([
      { sku: 'BACKPACK', quantity: 2 },
      { sku: 'BIKE-LIGHT', quantity: 1 },
    ]).then(({ status, body }) => {
      expect(status).to.eq(201);

      cy.sql<OrderRow>('SELECT id, customer_email, status, total FROM orders WHERE id = $1', [body.id]).then((rows) => {
        expect(rows).to.have.length(1);
        expect(rows[0]).to.include({ customer_email: email, status: 'NEW' });
        expect(Number(rows[0].total)).to.eq(body.total);
      });

      cy.sql<ItemRow>('SELECT sku, quantity, unit_price FROM order_items WHERE order_id = $1 ORDER BY sku', [
        body.id,
      ]).should('deep.equal', [
        { sku: 'BACKPACK', quantity: 2, unit_price: '29.99' },
        { sku: 'BIKE-LIGHT', quantity: 1, unit_price: '9.99' },
      ]);
    });
  });

  it('stores a total equal to the sum of quantity x unit price of its items', () => {
    createOrder([
      { sku: 'BACKPACK', quantity: 3 },
      { sku: 'ONESIE', quantity: 2 },
    ]).then(({ body }) => {
      // Recompute the total from the item rows in SQL and compare with the stored total
      cy.sql<{ stored: string; computed: string }>(
        `SELECT o.total AS stored, SUM(i.quantity * i.unit_price) AS computed
           FROM orders o JOIN order_items i ON i.order_id = o.id
          WHERE o.id = $1
          GROUP BY o.total`,
        [body.id]
      ).then(([row]) => {
        expect(row.stored).to.eq(row.computed);
        expect(row.stored).to.eq('105.95'); // 3 x 29.99 + 2 x 7.99
      });
    });
  });

  it('ignores a price sent by the client and stores the catalogue price', () => {
    createOrder([{ sku: 'BACKPACK', quantity: 1, unitPrice: 0.01 }]).then(({ body }) => {
      cy.sql<ItemRow>('SELECT unit_price FROM order_items WHERE order_id = $1', [body.id])
        .its('0.unit_price')
        .should('eq', '29.99');
    });
  });

  // Boundary value analysis on quantity (valid range 1..99): each case also checks
  // that a rejected request leaves no row in the database.
  const quantityCases = [
    { quantity: 0, accepted: false },
    { quantity: 1, accepted: true },
    { quantity: 99, accepted: true },
    { quantity: 100, accepted: false },
  ];

  quantityCases.forEach(({ quantity, accepted }) => {
    it(`quantity ${quantity} is ${accepted ? 'stored' : 'rejected and nothing is written'}`, () => {
      createOrder([{ sku: 'ONESIE', quantity }]).then(({ status }) => {
        expect(status).to.eq(accepted ? 201 : 400);
        countOrders().should('eq', accepted ? 1 : 0);
      });
    });
  });

  // Atomicity: the order row is inserted before the items. If one item fails, the
  // transaction must be rolled back so no half-written order is left behind.
  it('rolls back the whole order when one item has an unknown SKU', () => {
    createOrder([
      { sku: 'BACKPACK', quantity: 1 },
      { sku: 'DOES-NOT-EXIST', quantity: 1 },
    ]).then(({ status, body }) => {
      expect(status).to.eq(422);
      expect(body.error).to.include('unknown sku');
    });

    countOrders().should('eq', 0);
    cy.sql<{ count: string }>(
      `SELECT COUNT(*) AS count FROM order_items i
         LEFT JOIN orders o ON o.id = i.order_id
        WHERE o.id IS NULL`
    )
      .its('0.count')
      .should('eq', '0'); // no orphan items anywhere
  });

  it('deletes the order items together with the order (ON DELETE CASCADE)', () => {
    createOrder([{ sku: 'BIKE-LIGHT', quantity: 2 }]).then(({ body }) => {
      cy.request('DELETE', `${ordersUrl()}/${body.id}`).its('status').should('eq', 204);

      cy.sql<{ orders: string; items: string }>(
        `SELECT (SELECT COUNT(*) FROM orders WHERE id = $1) AS orders,
                (SELECT COUNT(*) FROM order_items WHERE order_id = $1) AS items`,
        [body.id]
      ).should('deep.equal', [{ orders: '0', items: '0' }]);
    });
  });
});
