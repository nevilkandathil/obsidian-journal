import { db } from '@/lib/db'
import { trades } from '@/lib/db/schema'
import { getDateRange } from '@/lib/timeframe'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { and, gte, lte, inArray, eq, or, desc } from 'drizzle-orm'

interface Props {
  timeframe: string
  from?: string
  to?: string
}

function PnlCell({ value, status }: { value: string | null; status: string }) {
  if (status === 'open' || value === null) {
    return <span className="text-muted-foreground">—</span>
  }
  const num = parseFloat(value)
  const color = num >= 0 ? 'text-[#00C896]' : 'text-[#C84B4B]'
  const sign  = num >= 0 ? '+' : ''
  return <span className={color}>{sign}${num.toFixed(2)}</span>
}

function holdDays(openedAt: string, closedAt: string | null): string {
  if (!closedAt) return '—'
  const diff =
    (new Date(closedAt).getTime() - new Date(openedAt).getTime()) /
    (1000 * 60 * 60 * 24)
  return `${Math.round(diff)}d`
}

export default async function TradeTable({ timeframe, from, to }: Props) {
  const range = getDateRange(timeframe, from, to)

  const rows = await db
    .select({
      id:          trades.id,
      underlying:  trades.underlying,
      optionType:  trades.optionType,
      strike:      trades.strike,
      expiry:      trades.expiry,
      status:      trades.status,
      openedAt:    trades.openedAt,
      closedAt:    trades.closedAt,
      totalQty:    trades.totalQty,
      avgEntry:    trades.avgEntry,
      avgExit:     trades.avgExit,
      totalPnl:    trades.totalPnl,
      totalPnlPct: trades.totalPnlPct,
    })
    .from(trades)
    .where(
      or(
        and(
          inArray(trades.status, ['closed', 'expired']),
          gte(trades.closedAt, range.from),
          lte(trades.closedAt, range.to)
        ),
        eq(trades.status, 'open')
      )
    )
    .orderBy(desc(trades.openedAt))
    .limit(200)

  return (
    <Card className="glass-card border-white/10 bg-white/[0.04]">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm text-muted-foreground font-medium">
          Trades — {rows.length} results
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-white/10">
              <tr className="text-muted-foreground text-xs">
                <th className="text-left py-2 px-4">Opened</th>
                <th className="text-left py-2 px-4">Underlying</th>
                <th className="text-left py-2 px-4">Type</th>
                <th className="text-right py-2 px-4">Strike</th>
                <th className="text-left py-2 px-4">Expiry</th>
                <th className="text-left py-2 px-4">Status</th>
                <th className="text-right py-2 px-4">Qty</th>
                <th className="text-right py-2 px-4">Avg Entry</th>
                <th className="text-right py-2 px-4">Avg Exit</th>
                <th className="text-right py-2 px-4">Hold</th>
                <th className="text-right py-2 px-4">P&L</th>
                <th className="text-right py-2 px-4">P&L %</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={12} className="text-center py-12 text-muted-foreground">
                    No trades found. Import your Questrade CSV to get started.
                  </td>
                </tr>
              ) : (
                rows.map((trade) => {
                  const pnl      = trade.totalPnl != null ? parseFloat(trade.totalPnl) : null
                  const pnlPct   = trade.totalPnlPct != null ? parseFloat(trade.totalPnlPct) : null
                  const isWin    = pnl != null && pnl > 0
                  const isLoss   = pnl != null && pnl <= 0
                  const isClosed = trade.status !== 'open'
                  return (
                    <tr
                      key={trade.id}
                      className={`border-b border-white/5 hover:bg-white/[0.02] transition-colors ${
                        isClosed && isWin
                          ? 'bg-[#00C896]/[0.03]'
                          : isClosed && isLoss
                          ? 'bg-[#C84B4B]/[0.03]'
                          : ''
                      }`}
                    >
                      <td className="py-2.5 px-4 text-muted-foreground text-xs">{trade.openedAt}</td>
                      <td className="py-2.5 px-4 font-medium">{trade.underlying}</td>
                      <td className="py-2.5 px-4 text-xs uppercase text-muted-foreground">{trade.optionType}</td>
                      <td className="py-2.5 px-4 text-right">${trade.strike}</td>
                      <td className="py-2.5 px-4 text-xs text-muted-foreground">{trade.expiry}</td>
                      <td className="py-2.5 px-4">
                        <Badge
                          variant="outline"
                          className={`text-xs ${
                            trade.status === 'open'
                              ? 'text-[#00C896] border-[#00C896]/30'
                              : trade.status === 'expired'
                              ? 'text-[#C84B4B] border-[#C84B4B]/30'
                              : 'text-muted-foreground border-white/20'
                          }`}
                        >
                          {trade.status}
                        </Badge>
                      </td>
                      <td className="py-2.5 px-4 text-right">{trade.totalQty}</td>
                      <td className="py-2.5 px-4 text-right">
                        {trade.avgEntry ? `$${parseFloat(trade.avgEntry).toFixed(2)}` : '—'}
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        {trade.avgExit ? `$${parseFloat(trade.avgExit).toFixed(2)}` : '—'}
                      </td>
                      <td className="py-2.5 px-4 text-right text-muted-foreground">
                        {holdDays(trade.openedAt, trade.closedAt ?? null)}
                      </td>
                      <td className="py-2.5 px-4 text-right tabular-nums">
                        <PnlCell value={trade.totalPnl ?? null} status={trade.status} />
                      </td>
                      <td className="py-2.5 px-4 text-right tabular-nums">
                        {trade.status !== 'open' && pnlPct != null ? (
                          <span className={pnlPct >= 0 ? 'text-[#00C896]' : 'text-[#C84B4B]'}>
                            {pnlPct >= 0 ? '+' : ''}{pnlPct.toFixed(1)}%
                          </span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  )
}
