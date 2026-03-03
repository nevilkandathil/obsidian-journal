CREATE TABLE IF NOT EXISTS trades (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  underlying    TEXT NOT NULL,
  option_type   TEXT NOT NULL,
  strike        NUMERIC(10,2) NOT NULL,
  expiry        DATE NOT NULL,
  status        TEXT NOT NULL DEFAULT 'open',
  opened_at     DATE NOT NULL,
  closed_at     DATE,
  total_qty     INTEGER NOT NULL,
  avg_entry     NUMERIC(12,4),
  avg_exit      NUMERIC(12,4),
  total_pnl     NUMERIC(12,2),
  total_pnl_pct NUMERIC(8,4),
  notes         TEXT,
  source        TEXT DEFAULT 'csv',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (underlying, expiry, strike, option_type, opened_at)
);

CREATE TABLE IF NOT EXISTS trade_legs (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trade_id         UUID NOT NULL REFERENCES trades(id) ON DELETE CASCADE,
  action           TEXT NOT NULL,
  quantity         INTEGER NOT NULL,
  price            NUMERIC(12,4) NOT NULL,
  gross_amount     NUMERIC(12,2) NOT NULL,
  commission       NUMERIC(8,2) NOT NULL,
  net_amount       NUMERIC(12,2) NOT NULL,
  executed_at      DATE NOT NULL,
  questrade_symbol TEXT,
  raw_description  TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS csv_imports (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  filename       TEXT NOT NULL,
  row_count      INTEGER NOT NULL,
  trades_created INTEGER NOT NULL,
  trades_updated INTEGER NOT NULL,
  imported_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_trades_opened       ON trades(opened_at DESC);
CREATE INDEX IF NOT EXISTS idx_trades_underlying   ON trades(underlying);
CREATE INDEX IF NOT EXISTS idx_trade_legs_trade_id ON trade_legs(trade_id);
CREATE INDEX IF NOT EXISTS idx_trades_closed_at    ON trades(closed_at DESC);
