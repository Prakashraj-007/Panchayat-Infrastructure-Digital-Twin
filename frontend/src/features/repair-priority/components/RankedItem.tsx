import { ChevronDown } from 'lucide-react'
import { AssetTypeTag, ButtonLink, ConditionBadge } from '@/shared/components/ui'
import { formatRupees } from '@/shared/format'
import { paths } from '@/shared/paths'
import type { RankedRepair } from '../api'

export function RankedItem({ item: { rank, asset, estimate, reasons } }: { item: RankedRepair }) {
  return (
    <li>
      <details className="group p-4" open={rank === 1}>
        <summary className="flex list-none items-center gap-4 [&::-webkit-details-marker]:hidden">
          <span className="w-8 shrink-0 text-center text-2xl font-bold text-brand tabular-nums">{rank}</span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">{asset.name}</span>
            <span className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1"><AssetTypeTag type={asset.type} /><ConditionBadge condition={asset.condition} /><span className="text-sm text-muted">{formatRupees(estimate)}</span></span>
          </span>
          <ChevronDown size={18} className="shrink-0 transition-transform group-open:rotate-180" aria-hidden />
        </summary>
        <div className="mt-3 space-y-3 pl-12">
          <p className="font-semibold">Why it is ranked here</p>
          <ul className="list-disc space-y-1 pl-5">{reasons.map((r) => <li key={r}>{r}</li>)}</ul>
          <ButtonLink variant="secondary" to={paths.asset(asset.id)}>Open passport</ButtonLink>
        </div>
      </details>
    </li>
  )
}
