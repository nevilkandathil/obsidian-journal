export const dynamic = 'force-dynamic'

import { db } from '@/lib/db'
import { trades } from '@/lib/db/schema'
import { inArray, asc } from 'drizzle-orm'
import { Suspense } from 'react'
import StatsMetrics from './stats-metrics'
import EquityCurve from './equity-curve'
import PnlByDay from './pnl-by-day'
import TopUnderlying from './top-underlying'

export default async function StatisticsPage() {
  const rows = await db
    .select({
      id:         trades.id,
      underlying: trades.underlying,
      optionType: trades.optionType,
      strike:     trades.strike,
      expiry:     trades.expiry,
      status:     trades.status,
      openedAt:   trades.openedAt,
      closedAt:   trades.closedAt,
      totalPnl:   trades.totalPnl,
      totalQty:   trades.totalQty,
      avgEntry:   trades.avgEntry,
    })
    .from(trades)
    .where(inArray(trades.status, ['closed', 'expired']))
    .orderBy(asc(trades.closedAt))

  // Normalize to plain objects with numeric values (client components receive serialisable props)
  const allTrades = rows.map((t) => ({
    id:          t.id,
    underlying:  t.underlying,
    option_type: t.optionType,
    strike:      t.strike,
    expiry:      t.expiry,
    status:      t.status,
    opened_at:   t.openedAt,
    closed_at:   t.closedAt,
    total_pnl:   parseFloat(t.totalPnl ?? '0'),
    total_qty:   t.totalQty,
    avg_entry:   t.avgEntry != null ? parseFloat(t.avgEntry) : null,
  }))

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-foreground">Statistics</h2>
        <p className="text-sm text-muted-foreground">Edge identification and performance analytics</p>
      </div>

      <Suspense fallback={<div className="h-32 glass-card rounded-xl animate-pulse" />}>
        <StatsMetrics trades={allTrades} />
      </Suspense>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Suspense fallback={<div className="h-64 glass-card rounded-xl animate-pulse" />}>
          <EquityCurve trades={allTrades} />
        </Suspense>
        <Suspense fallback={<div className="h-64 glass-card rounded-xl animate-pulse" />}>
          <PnlByDay trades={allTrades} />
        </Suspense>
      </div>

      <Suspense fallback={<div className="h-48 glass-card rounded-xl animate-pulse" />}>
        <TopUnderlying trades={allTrades} />
      </Suspense>
    </div>
  )
}
