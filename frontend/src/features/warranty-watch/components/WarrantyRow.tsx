import { Button, ButtonLink, ConditionBadge } from '@/shared/components/ui'
import { daysUntil, formatDate, relativeDays } from '@/shared/format'
import { paths } from '@/shared/paths'
import type { Warranty } from '../api'

export function WarrantyRow({ warranty: w, onInspect }: { warranty: Warranty; onInspect: () => void }) {
  const days = daysUntil(w.endsOn)
  return (
    <li className="grid gap-4 p-4 lg:grid-cols-[1fr_12rem_auto] lg:items-center">
      <div className="space-y-1">
        <p className="font-semibold">{w.assetName}</p>
        <p className="text-sm text-muted">{w.panchayat}. {w.contractor}.</p>
        <ConditionBadge condition={w.condition} />
      </div>
      <div>
        <p className="font-semibold">{days < 0 ? 'Ended' : 'Ends'} {relativeDays(days)}</p>
        <p className="text-sm text-muted">{formatDate(w.endsOn)}{days >= 0 && `. Inspect by ${formatDate(w.inspectBy)}.`}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={onInspect}>Plan inspection</Button>
        <ButtonLink to={`${paths.warranty}/${w.assetId}/notice`}>Draft notice</ButtonLink>
      </div>
    </li>
  )
}
