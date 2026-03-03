'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'

interface DayEntry {
  pnl: number
  count: number
}

interface Trade {
  id: string
  underlying: string
  option_type: string
  strike: number
  expiry: string
  status: string
  closed_at: string
  total_pnl: number
  total_qty: number
}

interface Props {
  year: number
  month: number
  dayData: Record<string, DayEntry>
  trades: Trade[]
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function pnlColor(pnl: number): string {
  if (pnl > 200) return 'bg-[#00C896]/30 border-[#00C896]/40 text-[#00C896]'
  if (pnl > 0) return 'bg-[#00C896]/15 border-[#00C896]/25 text-[#00C896]'
  if (pnl < -200) return 'bg-[#C84B4B]/30 border-[#C84B4B]/40 text-[#C84B4B]'
  if (pnl < 0) return 'bg-[#C84B4B]/15 border-[#C84B4B]/25 text-[#C84B4B]'
  return 'bg-white/5 border-white/10 text-muted-foreground'
}

export default function CalendarClient({ year, month, dayData, trades }: Props) {
  const router = useRouter()
  const [selectedDate, setSelectedDate] = useState<string | null>(null)

  const firstDayOfMonth = new Date(year, month - 1, 1).getDay()
  const daysInMonth = new Date(year, month, 0).getDate()

  function navigate(delta: number) {
    let newMonth = month + delta
    let newYear = year
    if (newMonth > 12) { newMonth = 1; newYear++ }
    if (newMonth < 1) { newMonth = 12; newYear-- }
    router.push(`/calendar?year=${newYear}&month=${newMonth}`)
  }

  const selectedTrades = selectedDate
    ? trades.filter((t) => t.closed_at === selectedDate)
    : []

  const selectedDayData = selectedDate ? dayData[selectedDate] : null

  // Build weeks: array of 7-slot rows (null = padding cell)
  const slots: (number | null)[] = [
    ...Array(firstDayOfMonth).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ]
  const weeks: (number | null)[][] = []
  for (let i = 0; i < slots.length; i += 7) {
    weeks.push(slots.slice(i, i + 7).concat(Array(7).fill(null)).slice(0, 7))
  }

  function weekPnl(week: (number | null)[]): number {
    return week.reduce<number>((sum, day) => {
      if (!day) return sum
      const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
      return sum + (dayData[dateStr]?.pnl ?? 0)
    }, 0)
  }

  return (
    <div className="h-[50vh] flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-foreground">
            {MONTH_NAMES[month - 1]} {year}
          </h2>
          <p className="text-sm text-muted-foreground">Daily P&L performance</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => navigate(-1)}
            className="p-2 rounded-lg hover:bg-white/5 text-muted-foreground hover:text-foreground transition-colors"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            onClick={() => navigate(1)}
            className="p-2 rounded-lg hover:bg-white/5 text-muted-foreground hover:text-foreground transition-colors"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      {/* Header row */}
      <div className="grid grid-cols-8 gap-2">
        {DAY_NAMES.map((d) => (
          <div key={d} className="text-center text-xs text-muted-foreground py-1">
            {d}
          </div>
        ))}
        <div className="text-center text-xs text-muted-foreground py-1">Week</div>
      </div>

      {/* Week rows */}
      <div className="flex-1 flex flex-col gap-2 min-h-0">
        {weeks.map((week, wi) => {
          const wPnl = weekPnl(week)
          const hasActivity = week.some((day) => {
            if (!day) return false
            const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
            return !!dayData[dateStr]
          })

          return (
            <div key={wi} className="flex-1 grid grid-cols-8 gap-2">
              {week.map((day, di) => {
                if (!day) return <div key={`empty-${wi}-${di}`} />
                const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
                const entry = dayData[dateStr]
                return (
                  <button
                    key={day}
                    onClick={() => entry && setSelectedDate(dateStr)}
                    className={`rounded-xl border p-2 min-h-0 flex flex-col transition-colors ${
                      entry
                        ? `${pnlColor(entry.pnl)} cursor-pointer hover:opacity-80`
                        : 'bg-white/[0.02] border-white/5 cursor-default'
                    }`}
                  >
                    <span className="text-xs font-medium mb-auto">{day}</span>
                    {entry && (
                      <>
                        <span className="text-xs font-semibold tabular-nums">
                          {entry.pnl >= 0 ? '+' : ''}${entry.pnl.toFixed(0)}
                        </span>
                        <span className="text-[10px] opacity-60">
                          {entry.count} trade{entry.count !== 1 ? 's' : ''}
                        </span>
                      </>
                    )}
                  </button>
                )
              })}

              {/* Weekly summary cell */}
              <div
                className={`rounded-xl border p-2 min-h-0 flex flex-col justify-center items-center ${
                  hasActivity
                    ? wPnl >= 0
                      ? 'bg-[#00C896]/[0.06] border-[#00C896]/20'
                      : 'bg-[#C84B4B]/[0.06] border-[#C84B4B]/20'
                    : 'bg-white/[0.01] border-white/5'
                }`}
              >
                {hasActivity ? (
                  <>
                    <span className="text-[10px] text-muted-foreground mb-1">total</span>
                    <span
                      className={`text-sm font-semibold tabular-nums ${
                        wPnl >= 0 ? 'text-[#00C896]' : 'text-[#C84B4B]'
                      }`}
                    >
                      {wPnl >= 0 ? '+' : ''}${wPnl.toFixed(0)}
                    </span>
                  </>
                ) : (
                  <span className="text-[10px] text-white/10">—</span>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Month summary */}
      {Object.keys(dayData).length > 0 && (
        <div className="flex gap-4 text-sm">
          <span className="text-muted-foreground">
            Month P&L:{' '}
            <span
              className={
                Object.values(dayData).reduce((s, d) => s + d.pnl, 0) >= 0
                  ? 'text-[#00C896]'
                  : 'text-[#C84B4B]'
              }
            >
              {Object.values(dayData).reduce((s, d) => s + d.pnl, 0) >= 0 ? '+' : ''}$
              {Object.values(dayData).reduce((s, d) => s + d.pnl, 0).toFixed(2)}
            </span>
          </span>
          <span className="text-muted-foreground">
            Trading days:{' '}
            <span className="text-foreground">{Object.keys(dayData).length}</span>
          </span>
        </div>
      )}

      {/* Day detail modal */}
      <Dialog open={!!selectedDate} onOpenChange={() => setSelectedDate(null)}>
        <DialogContent className="bg-[#0f0f10] border-white/10 max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-foreground">
              {selectedDate} —{' '}
              {selectedDayData && (
                <span
                  className={
                    selectedDayData.pnl >= 0 ? 'text-[#00C896]' : 'text-[#C84B4B]'
                  }
                >
                  {selectedDayData.pnl >= 0 ? '+' : ''}${selectedDayData.pnl.toFixed(2)}
                </span>
              )}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-2 mt-2">
            {selectedTrades.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between p-3 rounded-lg bg-white/5 border border-white/10"
              >
                <div>
                  <span className="font-medium text-sm">{t.underlying}</span>
                  <span className="text-xs text-muted-foreground ml-2">
                    {t.option_type.toUpperCase()} ${t.strike} exp {t.expiry}
                  </span>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    {t.total_qty} contract{t.total_qty !== 1 ? 's' : ''}
                  </div>
                </div>
                <div className="text-right">
                  <p
                    className={`font-semibold text-sm ${
                      t.total_pnl >= 0 ? 'text-[#00C896]' : 'text-[#C84B4B]'
                    }`}
                  >
                    {t.total_pnl >= 0 ? '+' : ''}${t.total_pnl.toFixed(2)}
                  </p>
                  <Badge
                    variant="outline"
                    className={`text-xs mt-0.5 ${
                      t.status === 'expired'
                        ? 'text-[#C84B4B] border-[#C84B4B]/30'
                        : 'text-muted-foreground border-white/20'
                    }`}
                  >
                    {t.status}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
