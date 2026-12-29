import { assetTypeLabel, conditionColor, conditionLabel, conditions, notInspectedColor } from '@/shared/labels'
import { ConditionKey } from '@/shared/map/ConditionKey'
import type { DashboardSummary } from '../api'

const groups = [...conditions, 'notInspected'] as const
const label = { ...conditionLabel, notInspected: 'Not inspected' }
const color = { ...conditionColor, notInspected: notInspectedColor }

export function ConditionByType({ rows }: { rows: DashboardSummary['byType'] }) {
  const shown = rows
    .map((r) => ({ ...r, total: groups.reduce((sum, c) => sum + r.counts[c], 0) }))
    .filter((r) => r.total > 0)
  const max = Math.max(...shown.map((r) => r.total))
  if (shown.length === 0) return <p className="text-muted">No assets in this area yet.</p>
  return (
    <div className="space-y-4">
      <ConditionKey notInspected />
      <dl className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-3">
        {shown.map(({ type, counts, total }) => (
          <div key={type} className="contents">
            <dt className="text-sm">{assetTypeLabel[type]}</dt>
            <dd className="flex gap-0.5" style={{ width: `${(total / max) * 100}%` }}>
              {groups.filter((c) => counts[c]).map((c) => (
                <span
                  key={c}
                  title={`${assetTypeLabel[type]}: ${counts[c]} ${label[c].toLowerCase()}`}
                  className="grid h-7 place-items-center rounded-xs text-sm font-semibold first:rounded-l last:rounded-r"
                  style={{ flex: counts[c], background: color[c], color: c === 'critical' || c === 'notInspected' ? '#fff' : '#14262a' }}
                >
                  <span aria-hidden>{counts[c]}</span>
                  <span className="sr-only">{counts[c]} {label[c]}</span>
                </span>
              ))}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
