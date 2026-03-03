'use server'

import { db } from '@/lib/db'
import { trades, tradeLegs, csvImports } from '@/lib/db/schema'
import { parseQuestradeCSV, ParsedLeg } from '@/lib/csv/questrade-parser'
import { revalidatePath } from 'next/cache'
import { eq, sql } from 'drizzle-orm'

export async function importCSV(formData: FormData) {
  const file = formData.get('file') as File | null
  if (!file) {
    return { success: false, error: 'No file provided' }
  }

  const text = await file.text()
  const { trades: parsedTrades, errors, rowCount } = parseQuestradeCSV(text)

  if (errors.length > 0) {
    console.warn('CSV parse warnings:', errors)
  }

  let tradesCreated = 0
  let tradesUpdated = 0

  for (const trade of parsedTrades) {
    // Upsert the trade (conflict on the unique 5-column key)
    const [tradeRow] = await db
      .insert(trades)
      .values({
        underlying:  trade.underlying,
        optionType:  trade.optionType,
        strike:      String(trade.strike),
        expiry:      trade.expiry,
        status:      trade.status,
        openedAt:    trade.openedAt,
        closedAt:    trade.closedAt ?? null,
        totalQty:    trade.totalQty,
        avgEntry:    trade.avgEntry ? String(trade.avgEntry) : null,
        avgExit:     trade.avgExit  ? String(trade.avgExit)  : null,
        totalPnl:    trade.totalPnl  != null ? String(trade.totalPnl)    : null,
        totalPnlPct: trade.totalPnlPct != null ? String(trade.totalPnlPct) : null,
        source:      'csv',
      })
      .onConflictDoUpdate({
        target: [trades.underlying, trades.expiry, trades.strike, trades.optionType, trades.openedAt],
        set: {
          status:      sql`EXCLUDED.status`,
          closedAt:    sql`EXCLUDED.closed_at`,
          totalQty:    sql`EXCLUDED.total_qty`,
          avgEntry:    sql`EXCLUDED.avg_entry`,
          avgExit:     sql`EXCLUDED.avg_exit`,
          totalPnl:    sql`EXCLUDED.total_pnl`,
          totalPnlPct: sql`EXCLUDED.total_pnl_pct`,
        },
      })
      .returning({ id: trades.id, createdAt: trades.createdAt })

    if (!tradeRow) continue

    const isNew = new Date(tradeRow.createdAt).getTime() > Date.now() - 5000
    if (isNew) tradesCreated++
    else tradesUpdated++

    // Replace legs idempotently
    await db.delete(tradeLegs).where(eq(tradeLegs.tradeId, tradeRow.id))

    const legRows = trade.legs.map((leg: ParsedLeg) => ({
      tradeId:         tradeRow.id,
      action:          leg.action,
      quantity:        leg.quantity,
      price:           String(leg.price),
      grossAmount:     String(leg.grossAmount),
      commission:      String(leg.commission),
      netAmount:       String(leg.netAmount),
      executedAt:      leg.executedAt,
      questradeSymbol: leg.questradeSymbol,
      rawDescription:  leg.rawDescription,
    }))

    if (legRows.length > 0) {
      await db.insert(tradeLegs).values(legRows)
    }
  }

  await db.insert(csvImports).values({
    filename:      file.name,
    rowCount,
    tradesCreated,
    tradesUpdated,
  })

  revalidatePath('/')
  revalidatePath('/calendar')
  revalidatePath('/statistics')

  return {
    success: true,
    tradesFound: parsedTrades.length,
    tradesCreated,
    tradesUpdated,
    errors: errors.slice(0, 5),
  }
}
