import { formatRupees } from '@/shared/format'
import type { DashboardSummary } from '../api'

const monthName = (month: string) => new Date(`${month}-01T00:00:00`).toLocaleDateString('en-IN', { month: 'short' })

/** One series, so one colour. Values are written on the bars, so no axis is needed. */
export function Expenditure({ months }: { months: DashboardSummary['expenditure'] }) {
  const max = Math.max(...months.map((m) => m.amount))
  return (
    <ol className="grid h-52 auto-cols-fr grid-flow-col gap-2 sm:gap-4">
      {months.map((m, i) => (
        <li key={m.month} title={`${monthName(m.month)}: ${formatRupees(m.amount)}`} className="flex h-full min-w-0 flex-col items-center justify-end text-center">
          <span className="text-sm font-semibold tabular-nums">{(m.amount / 1e5).toFixed(1)}</span>
          <span className="mt-1 w-full max-w-12 rounded-t bg-brand hover:bg-brand-dark" style={{ height: `${(m.amount / max) * 70}%` }} aria-hidden />
          <span className="w-full border-t border-line pt-1 text-sm text-muted">{monthName(m.month)}{i === months.length - 1 && <span className="sr-only"> (month so far)</span>}</span>
        </li>
      ))}
    </ol>
  )
}
