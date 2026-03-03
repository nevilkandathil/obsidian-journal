'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts'

interface Trade {
  closed_at: string | null
  total_pnl: number
}

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export default function PnlByDay({ trades }: { trades: Trade[] }) {
  const byDay: Record<number, number> = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 }

  for (const trade of trades) {
    if (!trade.closed_at) continue
    const dow = new Date(trade.closed_at).getDay()
    byDay[dow] = (byDay[dow] ?? 0) + trade.total_pnl
  }

  const data = Object.entries(byDay).map(([dow, pnl]) => ({
    day: DAY_NAMES[parseInt(dow)],
    pnl: parseFloat(pnl.toFixed(2)),
  }))

  return (
    <Card className="glass-card border-white/10 bg-white/[0.04]">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm text-muted-foreground font-medium">
          P&L by Day of Week
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={data} barSize={28}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
            <XAxis
              dataKey="day"
              tick={{ fill: 'rgba(237,237,237,0.4)', fontSize: 11 }}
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
              formatter={(value: number) => [`$${value.toFixed(2)}`, 'Net P&L']}
            />
            <Bar dataKey="pnl" radius={[4, 4, 0, 0]}>
              {data.map((entry, i) => (
                <Cell
                  key={i}
                  fill={entry.pnl >= 0 ? '#00C896' : '#C84B4B'}
                  fillOpacity={0.8}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}
