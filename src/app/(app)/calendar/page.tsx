export const dynamic = 'force-dynamic'

import { db } from '@/lib/db'
import { trades } from '@/lib/db/schema'
import { and, gte, lte, inArray, asc } from 'drizzle-orm'
import CalendarClient from './calendar-client'

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ year?: string; month?: string }>
}) {
  const { year: yearStr, month: monthStr } = await searchParams
  const now   = new Date()
  const year  = parseInt(yearStr  ?? String(now.getFullYear()))
  const month = parseInt(monthStr ?? String(now.getMonth() + 1))

  const firstDay  = `${year}-${String(month).padStart(2, '0')}-01`
  const lastDay   = new Date(year, month, 0)
  const lastDayStr = `${year}-${String(month).padStart(2, '0')}-${String(lastDay.getDate()).padStart(2, '0')}`

  const monthTrades = await db
    .select({
      id:         trades.id,
      underlying: trades.underlying,
      optionType: trades.optionType,
      strike:     trades.strike,
      expiry:     trades.expiry,
      status:     trades.status,
      closedAt:   trades.closedAt,
      totalPnl:   trades.totalPnl,
      totalQty:   trades.totalQty,
    })
    .from(trades)
    .where(
      and(
        inArray(trades.status, ['closed', 'expired']),
        gte(trades.closedAt, firstDay),
        lte(trades.closedAt, lastDayStr)
      )
    )
    .orderBy(asc(trades.closedAt))

  // Aggregate by date
  const dayMap = new Map<string, { pnl: number; count: number }>()
  for (const row of monthTrades) {
    const key = row.closedAt!
    if (!dayMap.has(key)) dayMap.set(key, { pnl: 0, count: 0 })
    const entry = dayMap.get(key)!
    entry.pnl   += parseFloat(row.totalPnl ?? '0')
    entry.count += 1
  }

  const dayData = Object.fromEntries(dayMap)

  const tradesForClient = monthTrades.map((t) => ({
    id:          t.id,
    underlying:  t.underlying,
    option_type: t.optionType,
    strike:      parseFloat(t.strike),
    expiry:      t.expiry,
    status:      t.status,
    closed_at:   t.closedAt as string,
    total_pnl:   t.totalPnl != null ? parseFloat(t.totalPnl) : 0,
    total_qty:   t.totalQty,
  }))

  return (
    <CalendarClient
      year={year}
      month={month}
      dayData={dayData}
      trades={tradesForClient}
    />
  )
}
