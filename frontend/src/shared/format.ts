const dateFormat = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

const parse = (iso: string) => new Date(`${iso}T00:00:00`)

/** ISO date a number of days from today. Negative numbers are in the past. */
export function daysFromToday(days: number): string {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-')
}

export function daysUntil(iso: string): number {
  return Math.round((parse(iso).getTime() - parse(daysFromToday(0)).getTime()) / 86_400_000)
}

export const formatDate = (iso: string) => dateFormat.format(parse(iso))

/** 1250000 -> "₹12.5 lakh" */
export function formatRupees(value: number): string {
  if (value >= 1e7) return `₹${+(value / 1e7).toFixed(2)} crore`
  if (value >= 1e5) return `₹${+(value / 1e5).toFixed(1)} lakh`
  return `₹${value.toLocaleString('en-IN')}`
}

export function relativeDays(days: number): string {
  if (days === 0) return 'today'
  const n = Math.abs(days)
  const unit = n === 1 ? 'day' : 'days'
  return days > 0 ? `in ${n} ${unit}` : `${n} ${unit} ago`
}
