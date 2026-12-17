CREATE TABLE IF NOT EXISTS products (
  id          serial PRIMARY KEY,
  name        text NOT NULL,
  brand       text,
  notes       text,
  archived    boolean NOT NULL DEFAULT false,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS variants (
  id          serial PRIMARY KEY,
  product_id  int NOT NULL REFERENCES products(id),
  size_ml     int NOT NULL CHECK (size_ml >= 0),
  kind        text NOT NULL DEFAULT 'bottle' CHECK (kind IN ('decant', 'bottle')),
  sell_cents  int NOT NULL CHECK (sell_cents >= 0),
  cost_cents  int NOT NULL CHECK (cost_cents >= 0),
  stock       int NOT NULL DEFAULT 0 CHECK (stock >= 0),
  volume_ml   int NOT NULL DEFAULT 0 CHECK (volume_ml >= 0),
  converted_from       int REFERENCES variants(id) ON DELETE SET NULL,
  container_cost_cents int NOT NULL DEFAULT 0 CHECK (container_cost_cents >= 0),
  archived    boolean NOT NULL DEFAULT false,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sales (
  id                serial PRIMARY KEY,
  variant_id        int NOT NULL REFERENCES variants(id),
  qty               int NOT NULL CHECK (qty > 0),
  unit_sell_cents   int NOT NULL,
  unit_cost_cents   int NOT NULL,
  extra_cost_cents  int NOT NULL DEFAULT 0,
  buyer_name        text,
  sold_at           timestamptz NOT NULL,
  created_at        timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS expenses (
  id           serial PRIMARY KEY,
  amount_cents int NOT NULL CHECK (amount_cents > 0),
  note         text,
  spent_at     timestamptz NOT NULL,
  created_at   timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS product_images (
  product_id  int PRIMARY KEY REFERENCES products(id) ON DELETE CASCADE,
  mime        text NOT NULL,
  bytes       bytea NOT NULL,
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS variants_product_id_idx ON variants (product_id);
CREATE INDEX IF NOT EXISTS sales_sold_at_idx ON sales (sold_at);
CREATE INDEX IF NOT EXISTS expenses_spent_at_idx ON expenses (spent_at);

-- Upgrade an older database to the decant/whole-bottle split; no-op on a fresh one.
ALTER TABLE variants ADD COLUMN IF NOT EXISTS kind text NOT NULL DEFAULT 'bottle'
  CHECK (kind IN ('decant', 'bottle'));
-- Each variants row is one stock batch, so the same size may appear more than once at
-- different prices. This drops the one-row-per-size rule older databases still carry.
ALTER TABLE variants DROP CONSTRAINT IF EXISTS variants_product_id_size_ml_key;
ALTER TABLE variants DROP CONSTRAINT IF EXISTS variants_product_id_size_ml_kind_key;

-- Sizes are decants; a full bottle is a 0 ml row.
ALTER TABLE variants DROP CONSTRAINT IF EXISTS variants_size_ml_check;
ALTER TABLE variants ADD CONSTRAINT variants_size_ml_check CHECK (size_ml >= 0);
UPDATE variants SET kind = 'decant' WHERE kind = 'bottle' AND size_ml > 0;

-- Full bottles carry their volume for bottle-to-decant conversion; older bottles assume 100 ml.
ALTER TABLE variants ADD COLUMN IF NOT EXISTS volume_ml int NOT NULL DEFAULT 0;
UPDATE variants SET volume_ml = 100 WHERE kind = 'bottle' AND volume_ml = 0;

-- Conversion history: which bottle a decant batch was poured from, and the empty
-- decant container cost included in its allocated unit cost.
ALTER TABLE variants ADD COLUMN IF NOT EXISTS converted_from int REFERENCES variants(id) ON DELETE SET NULL;
ALTER TABLE variants ADD COLUMN IF NOT EXISTS container_cost_cents int NOT NULL DEFAULT 0;
