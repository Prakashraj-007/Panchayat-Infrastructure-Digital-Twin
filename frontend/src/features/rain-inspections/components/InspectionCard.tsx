import { ChevronDown } from 'lucide-react'
import { Checklist } from '@/shared/components/Checklist'
import { Button, ButtonLink, ConditionBadge } from '@/shared/components/ui'
import { paths } from '@/shared/paths'
import type { RainInspection } from '../api'

export function InspectionCard({ inspection: { asset, reason, checklist }, onFinish }: { inspection: RainInspection; onFinish: () => void }) {
  return (
    <details className="group p-4">
      <summary className="flex list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
        <span>
          <span className="block font-semibold">{asset.name}</span>
          <span className="block text-sm text-muted">{reason}</span>
        </span>
        <span className="flex shrink-0 items-center gap-2"><ConditionBadge condition={asset.condition} /><ChevronDown size={18} className="transition-transform group-open:rotate-180" aria-hidden /></span>
      </summary>
      <div className="mt-4 space-y-4">
        <Checklist legend="After-rain checklist" items={checklist} />
        <div className="flex flex-wrap gap-2">
          <Button onClick={onFinish}>Finish inspection</Button>
          <ButtonLink variant="secondary" to={paths.asset(asset.id)}>Open passport</ButtonLink>
        </div>
      </div>
    </details>
  )
}
