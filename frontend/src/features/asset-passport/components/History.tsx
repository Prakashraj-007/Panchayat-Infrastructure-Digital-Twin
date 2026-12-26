import { ConditionBadge, Panel } from '@/shared/components/ui'
import { formatDate, formatRupees } from '@/shared/format'
import type { Passport } from '../api'

export function History({ passport }: { passport: Passport }) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Panel title="Works">
        <ul className="divide-y divide-line">
          {passport.works.map((w) => (
            <li key={w.id} className="py-3 first:pt-0 last:pb-0">
              <p className="font-semibold">{w.title}</p>
              <p className="text-sm text-muted">{[w.startedOn ? formatDate(w.startedOn) : 'Not started', w.cost !== null && formatRupees(w.cost), w.contractor].filter(Boolean).join('. ')}.{w.status === 'open' && ' Still open.'}</p>
            </li>
          ))}
        </ul>
      </Panel>
      <Panel title="Inspections">
        <ul className="divide-y divide-line">
          {passport.inspections.map((i) => (
            <li key={i.id} className="space-y-1 py-3 first:pt-0 last:pb-0">
              <p className="flex items-center justify-between gap-2 font-semibold">{formatDate(i.date)} <ConditionBadge condition={i.condition} /></p>
              <p className="text-sm">{i.notes}</p>
              <p className="text-sm text-muted">{i.inspector}</p>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  )
}
