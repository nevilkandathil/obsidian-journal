'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'

interface Trade {
  closed_at: string | null
  total_pnl: number
}

interface Props {
  trades: Trade[]
}

export default function EquityCurve({ trades }: Props) {
  // Build cumulative P&L series
  const sorted = [...trades]
    .filter((t) => t.closed_at)
    .sort((a, b) => new Date(a.closed_at!).getTime() - new Date(b.closed_at!).getTime())

  let cumPnl = 0
  const data = sorted.map((t) => {
    cumPnl += t.total_pnl
    return {
      date: t.closed_at!,
      pnl: parseFloat(cumPnl.toFixed(2)),
    }
  })

  const isPositive = cumPnl >= 0

  return (
    <Card className="glass-card border-white/10 bg-white/[0.04]">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm text-muted-foreground font-medium">
          Equity Curve
        </CardTitle>
        <p className={`text-lg font-semibold tabular-nums ${isPositive ? 'text-[#00C896]' : 'text-[#C84B4B]'}`}>
          {isPositive ? '+' : ''}${cumPnl.toFixed(2)}
        </p>
      </CardHeader>
      <CardContent>
        {data.length === 0 ? (
          <div className="h-48 flex items-center justify-center text-sm text-muted-foreground">
            No closed trades yet
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis
                dataKey="date"
                tick={{ fill: 'rgba(237,237,237,0.4)', fontSize: 10 }}
                tickFormatter={(v: string) => v.slice(5)}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: 'rgba(237,237,237,0.4)', fontSize: 10 }}
                tickFormatter={(v: number) => `$${v}`}
                axisLine={false}
                tickLine={false}
                width={55}
              />
              <Tooltip
                contentStyle={{
                  background: '#0f0f10',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: '8px',
                  fontSize: '12px',
                  color: '#EDEDED',
                }}
                formatter={(value: number) => [`$${value.toFixed(2)}`, 'Cumulative P&L']}
              />
              <Line
                type="monotone"
                dataKey="pnl"
                stroke="#00C896"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4, fill: '#00C896' }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  )
}
