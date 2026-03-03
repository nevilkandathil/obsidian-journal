export const dynamic = 'force-dynamic'

import { Suspense } from 'react'
import MetricTiles from './dashboard/metric-tiles'
import TradeTable from './dashboard/trade-table'
import TimeframeNav from './dashboard/timeframe-nav'

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ timeframe?: string; from?: string; to?: string }>
}) {
  const params = await searchParams
  const timeframe = params.timeframe ?? 'this_month'

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-foreground">Dashboard</h2>
        <p className="text-sm text-muted-foreground">Your trading performance at a glance</p>
      </div>

      <TimeframeNav active={timeframe} />

      <Suspense fallback={<MetricTilesSkeleton />}>
        <MetricTiles timeframe={timeframe} from={params.from} to={params.to} />
      </Suspense>

      <Suspense fallback={<TableSkeleton />}>
        <TradeTable timeframe={timeframe} from={params.from} to={params.to} />
      </Suspense>
    </div>
  )
}

function MetricTilesSkeleton() {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="glass-card rounded-xl p-4 h-24 animate-pulse bg-white/5" />
      ))}
    </div>
  )
}

function TableSkeleton() {
  return (
    <div className="glass-card rounded-xl p-4 h-64 animate-pulse bg-white/5" />
  )
}
