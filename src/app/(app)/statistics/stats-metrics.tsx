import { Card, CardContent } from '@/components/ui/card'

interface Trade {
  id: string
  total_pnl: number
  opened_at: string
  closed_at: string | null
  avg_entry: number | null
  total_qty: number
}

function holdDays(openedAt: string, closedAt: string | null): number {
  if (!closedAt) return 0
  return Math.round(
    (new Date(closedAt).getTime() - new Date(openedAt).getTime()) / (1000 * 60 * 60 * 24)
  )
}

export default function StatsMetrics({ trades }: { trades: Trade[] }) {
  const wins = trades.filter((t) => t.total_pnl > 0)
  const losses = trades.filter((t) => t.total_pnl <= 0)

  const winRate = trades.length > 0 ? (wins.length / trades.length) * 100 : 0
  const totalWins = wins.reduce((s, t) => s + t.total_pnl, 0)
  const totalLosses = Math.abs(losses.reduce((s, t) => s + t.total_pnl, 0))
  const profitFactor = totalLosses > 0 ? totalWins / totalLosses : totalWins > 0 ? Infinity : 0
  const expectancy =
    trades.length > 0
      ? trades.reduce((s, t) => s + t.total_pnl, 0) / trades.length
      : 0

  const avgHoldWins =
    wins.length > 0
      ? wins.reduce((s, t) => s + holdDays(t.opened_at, t.closed_at), 0) / wins.length
      : 0
  const avgHoldLosses =
    losses.length > 0
      ? losses.reduce((s, t) => s + holdDays(t.opened_at, t.closed_at), 0) / losses.length
      : 0

  const largestWin = wins.length > 0 ? Math.max(...wins.map((t) => t.total_pnl)) : 0
  const largestLoss = losses.length > 0 ? Math.min(...losses.map((t) => t.total_pnl)) : 0

  // Streak calculation
  let currentStreak = 0
  let streakType: 'win' | 'loss' | null = null
  for (let i = trades.length - 1; i >= 0; i--) {
    const isWin = trades[i].total_pnl > 0
    if (streakType === null) {
      streakType = isWin ? 'win' : 'loss'
      currentStreak = 1
    } else if ((streakType === 'win') === isWin) {
      currentStreak++
    } else {
      break
    }
  }

  const tiles = [
    {
      label: 'Win Rate',
      value: `${winRate.toFixed(1)}%`,
      colored: winRate >= 50,
      positive: winRate >= 50,
    },
    {
      label: 'Expectancy',
      value: expectancy !== 0 ? `${expectancy >= 0 ? '+' : ''}$${expectancy.toFixed(2)}` : '—',
      colored: true,
      positive: expectancy >= 0,
    },
    {
      label: 'Profit Factor',
      value: isFinite(profitFactor) ? profitFactor.toFixed(2) : '∞',
      colored: profitFactor >= 1,
      positive: profitFactor >= 1,
    },
    {
      label: 'Avg Hold (Wins)',
      value: wins.length > 0 ? `${avgHoldWins.toFixed(1)}d` : '—',
      colored: false,
      positive: null,
    },
    {
      label: 'Avg Hold (Losses)',
      value: losses.length > 0 ? `${avgHoldLosses.toFixed(1)}d` : '—',
      colored: false,
      positive: null,
    },
    {
      label: 'Largest Win',
      value: largestWin > 0 ? `+$${largestWin.toFixed(2)}` : '—',
      colored: true,
      positive: true,
    },
    {
      label: 'Largest Loss',
      value: largestLoss < 0 ? `-$${Math.abs(largestLoss).toFixed(2)}` : '—',
      colored: true,
      positive: false,
    },
    {
      label: 'Current Streak',
      value:
        currentStreak > 0
          ? `${currentStreak} ${streakType === 'win' ? 'W' : 'L'}`
          : '—',
      colored: currentStreak > 0,
      positive: streakType === 'win',
    },
  ]

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4">
      {tiles.map((tile) => (
        <Card key={tile.label} className="glass-card border-white/10 bg-white/[0.04]">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground mb-1 leading-tight">{tile.label}</p>
            <p
              className={`text-base font-semibold tabular-nums ${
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
