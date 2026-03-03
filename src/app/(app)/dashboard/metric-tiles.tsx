import { db } from '@/lib/db'
import { trades } from '@/lib/db/schema'
import { getDateRange } from '@/lib/timeframe'
import { Card, CardContent } from '@/components/ui/card'
import { and, gte, lte, inArray, eq, count } from 'drizzle-orm'

interface Props {
  timeframe: string
  from?: string
  to?: string
}

function fmt(n: number, signed = false) {
  const s = signed && n > 0 ? '+' : ''
  return `${s}$${Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export default async function MetricTiles({ timeframe, from, to }: Props) {
  const range = getDateRange(timeframe, from, to)

  const closedTrades = await db
    .select({ totalPnl: trades.totalPnl })
    .from(trades)
    .where(
      and(
        inArray(trades.status, ['closed', 'expired']),
        gte(trades.closedAt, range.from),
        lte(trades.closedAt, range.to)
      )
    )

  const [{ openCount }] = await db
    .select({ openCount: count() })
    .from(trades)
    .where(eq(trades.status, 'open'))

  const closed = closedTrades.map((t) => ({ total_pnl: parseFloat(t.totalPnl ?? '0') }))
  const wins   = closed.filter((t) => t.total_pnl > 0)
  const losses = closed.filter((t) => t.total_pnl <= 0)

  const totalPnl = closed.reduce((sum, t) => sum + t.total_pnl, 0)
  const avgWin   = wins.length > 0   ? wins.reduce((sum, t)   => sum + t.total_pnl, 0) / wins.length   : 0
  const avgLoss  = losses.length > 0 ? losses.reduce((sum, t) => sum + t.total_pnl, 0) / losses.length : 0

  const tiles = [
    { label: 'Total P&L',       value: fmt(totalPnl, true),             positive: totalPnl >= 0, colored: true  },
    { label: 'Winners',         value: wins.length.toString(),           positive: true,          colored: false },
    { label: 'Losers',          value: losses.length.toString(),         positive: false,         colored: false },
    { label: 'Avg Win',         value: avgWin  !== 0 ? fmt(avgWin)  : '—', positive: true,       colored: true  },
    { label: 'Avg Loss',        value: avgLoss !== 0 ? fmt(avgLoss) : '—', positive: false,      colored: true  },
    { label: 'Open Contracts',  value: openCount.toString(),             positive: null,          colored: false },
  ]

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
      {tiles.map((tile) => (
        <Card key={tile.label} className="glass-card border-white/10 bg-white/[0.04]">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground mb-1">{tile.label}</p>
            <p
              className={`text-lg font-semibold tabular-nums ${
                tile.colored
                  ? tile.positive
                    ? 'text-[#00C896]'
                    : 'text-[#C84B4B]'
                  : 'text-foreground'
              }`}
            >
              {tile.value}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
