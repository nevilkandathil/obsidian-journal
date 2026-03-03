import { pgTable, uuid, text, numeric, integer, date, timestamp } from 'drizzle-orm/pg-core'
import { sql } from 'drizzle-orm'

export const trades = pgTable('trades', {
  id:          uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  underlying:  text('underlying').notNull(),
  optionType:  text('option_type').notNull(),
  strike:      numeric('strike', { precision: 10, scale: 2 }).notNull(),
  expiry:      date('expiry').notNull(),
  status:      text('status').notNull().default('open'),
  openedAt:    date('opened_at').notNull(),
  closedAt:    date('closed_at'),
  totalQty:    integer('total_qty').notNull(),
  avgEntry:    numeric('avg_entry', { precision: 12, scale: 4 }),
  avgExit:     numeric('avg_exit', { precision: 12, scale: 4 }),
  totalPnl:    numeric('total_pnl', { precision: 12, scale: 2 }),
  totalPnlPct: numeric('total_pnl_pct', { precision: 8, scale: 4 }),
  notes:       text('notes'),
  source:      text('source').default('csv'),
  createdAt:   timestamp('created_at', { withTimezone: true }).notNull().default(sql`NOW()`),
})

export const tradeLegs = pgTable('trade_legs', {
  id:              uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  tradeId:         uuid('trade_id').notNull().references(() => trades.id, { onDelete: 'cascade' }),
  action:          text('action').notNull(),
  quantity:        integer('quantity').notNull(),
  price:           numeric('price', { precision: 12, scale: 4 }).notNull(),
  grossAmount:     numeric('gross_amount', { precision: 12, scale: 2 }).notNull(),
  commission:      numeric('commission', { precision: 8, scale: 2 }).notNull(),
  netAmount:       numeric('net_amount', { precision: 12, scale: 2 }).notNull(),
  executedAt:      date('executed_at').notNull(),
  questradeSymbol: text('questrade_symbol'),
  rawDescription:  text('raw_description'),
  createdAt:       timestamp('created_at', { withTimezone: true }).notNull().default(sql`NOW()`),
})

export const csvImports = pgTable('csv_imports', {
  id:            uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  filename:      text('filename').notNull(),
  rowCount:      integer('row_count').notNull(),
  tradesCreated: integer('trades_created').notNull(),
  tradesUpdated: integer('trades_updated').notNull(),
  importedAt:    timestamp('imported_at', { withTimezone: true }).notNull().default(sql`NOW()`),
})
