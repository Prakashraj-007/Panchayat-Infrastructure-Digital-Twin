import { daysUntil, formatDate, relativeDays } from '@/shared/format'
import type { FieldTask, TaskKind } from '../api'

export const taskLabel: Record<TaskKind, string> = { routine: 'Routine inspection', warranty: 'Warranty check', rain: 'Rain check' }

/** "Was due 2 Jan 2027, 5 days ago". Late tasks are bold, because colours are only for condition. */
export function DueText({ task }: { task: FieldTask }) {
  if (!task.dueOn) return <span className="text-muted">No date set</span>
  const days = daysUntil(task.dueOn)
  return (
    <span className={days < 0 ? 'font-bold text-ink' : 'text-muted'}>
      {days < 0 ? 'Overdue. Was due' : 'Due'} {formatDate(task.dueOn)}, {relativeDays(days)}
    </span>
  )
}
