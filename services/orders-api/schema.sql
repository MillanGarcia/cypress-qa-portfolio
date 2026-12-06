-- Schema of the demo orders service. Applied by the service on start-up (idempotent).

CREATE TABLE IF NOT EXISTS products (
  sku   TEXT PRIMARY KEY,
  name  TEXT NOT NULL,
  price NUMERIC(10, 2) NOT NULL CHECK (price >= 0)
);

CREATE TABLE IF NOT EXISTS orders (
  id             SERIAL PRIMARY KEY,
  customer_email TEXT NOT NULL,
  status         TEXT NOT NULL DEFAULT 'NEW',
  total          NUMERIC(10, 2) NOT NULL DEFAULT 0,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS order_items (
  order_id   INTEGER NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  sku        TEXT NOT NULL REFERENCES products (sku),
  quantity   INTEGER NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(10, 2) NOT NULL,
  PRIMARY KEY (order_id, sku)
);

INSERT INTO products (sku, name, price) VALUES
  ('BACKPACK', 'Backpack', 29.99),
  ('BIKE-LIGHT', 'Bike Light', 9.99),
  ('ONESIE', 'Onesie', 7.99)
ON CONFLICT (sku) DO NOTHING;
