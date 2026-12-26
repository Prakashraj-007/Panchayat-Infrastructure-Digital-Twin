import { assetTypeLabel, conditionColor, conditionLabel, conditions } from '@/shared/labels'
import { ConditionKey } from '@/shared/map/ConditionKey'
import type { DashboardSummary } from '../api'

export function ConditionByType({ rows }: { rows: DashboardSummary['byType'] }) {
  const shown = rows
    .map((r) => ({ ...r, total: conditions.reduce((sum, c) => sum + r.counts[c], 0) }))
    .filter((r) => r.total > 0)
  const max = Math.max(...shown.map((r) => r.total))
  return (
    <div className="space-y-4">
      <ConditionKey />
      <dl className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-3">
        {shown.map(({ type, counts, total }) => (
          <div key={type} className="contents">
            <dt className="text-sm">{assetTypeLabel[type]}</dt>
            <dd className="flex gap-0.5" style={{ width: `${(total / max) * 100}%` }}>
              {conditions.filter((c) => counts[c]).map((c) => (
                <span
                  key={c}
                  title={`${assetTypeLabel[type]}: ${counts[c]} ${conditionLabel[c].toLowerCase()}`}
                  className="grid h-7 place-items-center rounded-xs text-sm font-semibold first:rounded-l last:rounded-r"
                  style={{ flex: counts[c], background: conditionColor[c], color: c === 'critical' ? '#fff' : '#14262a' }}
                >
                  <span aria-hidden>{counts[c]}</span>
                  <span className="sr-only">{counts[c]} {conditionLabel[c]}</span>
                </span>
              ))}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
