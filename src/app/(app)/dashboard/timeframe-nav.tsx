'use client'

import { useRouter, useSearchParams } from 'next/navigation'

const OPTIONS = [
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'this_week', label: 'This Week' },
  { value: 'last_week', label: 'Last Week' },
  { value: 'this_month', label: 'This Month' },
  { value: 'last_month', label: 'Last Month' },
  { value: 'this_year', label: 'This Year' },
  { value: 'all', label: 'All Time' },
]

export default function TimeframeNav({ active }: { active: string }) {
  const router = useRouter()
  const searchParams = useSearchParams()

  function setTimeframe(value: string) {
    const params = new URLSearchParams(searchParams.toString())
    params.set('timeframe', value)
    params.delete('from')
    params.delete('to')
    router.push(`/?${params.toString()}`)
  }

  return (
    <div className="flex gap-1 flex-wrap">
      {OPTIONS.map((opt) => (
        <button
          key={opt.value}
          onClick={() => setTimeframe(opt.value)}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
            active === opt.value
              ? 'bg-[#00C896]/15 text-[#00C896] border border-[#00C896]/30'
              : 'text-muted-foreground hover:text-foreground hover:bg-white/5 border border-transparent'
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  )
}
