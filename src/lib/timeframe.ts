export type Timeframe =
  | 'today'
  | 'yesterday'
  | 'this_week'
  | 'last_week'
  | 'this_month'
  | 'last_month'
  | 'this_year'
  | 'all'
  | 'custom'

export function getDateRange(
  timeframe: string,
  from?: string,
  to?: string
): { from: string; to: string } {
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  const fmt = (d: Date) =>
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

  const today = fmt(now)

  const startOfWeek = new Date(now)
  startOfWeek.setDate(now.getDate() - now.getDay())

  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
  const startOfYear = new Date(now.getFullYear(), 0, 1)

  switch (timeframe) {
    case 'today':
      return { from: today, to: today }

    case 'yesterday': {
      const y = new Date(now)
      y.setDate(now.getDate() - 1)
      return { from: fmt(y), to: fmt(y) }
    }

    case 'this_week': {
      const end = new Date(startOfWeek)
      end.setDate(startOfWeek.getDate() + 6)
      return { from: fmt(startOfWeek), to: fmt(end) }
    }

    case 'last_week': {
      const prevStart = new Date(startOfWeek)
      prevStart.setDate(startOfWeek.getDate() - 7)
      const prevEnd = new Date(startOfWeek)
      prevEnd.setDate(startOfWeek.getDate() - 1)
      return { from: fmt(prevStart), to: fmt(prevEnd) }
    }

    case 'this_month':
      return { from: fmt(startOfMonth), to: today }

    case 'last_month': {
      const lmStart = new Date(now.getFullYear(), now.getMonth() - 1, 1)
      const lmEnd = new Date(now.getFullYear(), now.getMonth(), 0)
      return { from: fmt(lmStart), to: fmt(lmEnd) }
    }

    case 'this_year':
      return { from: fmt(startOfYear), to: today }

    case 'all':
      return { from: '2020-01-01', to: '2099-12-31' }

    case 'custom':
      return {
        from: from ?? fmt(startOfMonth),
        to: to ?? today,
      }

    default:
      return { from: fmt(startOfMonth), to: today }
  }
}
