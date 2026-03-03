import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface Trade {
  underlying: string
  total_pnl: number
}

export default function TopUnderlying({ trades }: { trades: Trade[] }) {
  // Aggregate P&L per underlying
  const map = new Map<string, { pnl: number; count: number; wins: number }>()

  for (const trade of trades) {
    if (!map.has(trade.underlying)) {
      map.set(trade.underlying, { pnl: 0, count: 0, wins: 0 })
    }
    const entry = map.get(trade.underlying)!
    entry.pnl += trade.total_pnl
    entry.count++
    if (trade.total_pnl > 0) entry.wins++
  }

  const sorted = Array.from(map.entries())
    .map(([underlying, stats]) => ({ underlying, ...stats }))
    .sort((a, b) => b.pnl - a.pnl)

  return (
    <Card className="glass-card border-white/10 bg-white/[0.04]">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm text-muted-foreground font-medium">
          P&L by Underlying
        </CardTitle>
      </CardHeader>
      <CardContent>
        {sorted.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-6">No data yet</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-white/10">
                <tr className="text-muted-foreground text-xs">
                  <th className="text-left py-2 px-3">Underlying</th>
                  <th className="text-right py-2 px-3">Trades</th>
                  <th className="text-right py-2 px-3">Win Rate</th>
                  <th className="text-right py-2 px-3">Net P&L</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((row) => (
                  <tr key={row.underlying} className="border-b border-white/5">
                    <td className="py-2 px-3 font-medium">{row.underlying}</td>
                    <td className="py-2 px-3 text-right text-muted-foreground">
                      {row.count}
                    </td>
                    <td className="py-2 px-3 text-right text-muted-foreground">
                      {((row.wins / row.count) * 100).toFixed(0)}%
                    </td>
                    <td
                      className={`py-2 px-3 text-right font-semibold tabular-nums ${
                        row.pnl >= 0 ? 'text-[#00C896]' : 'text-[#C84B4B]'
                      }`}
                    >
                      {row.pnl >= 0 ? '+' : ''}${row.pnl.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
