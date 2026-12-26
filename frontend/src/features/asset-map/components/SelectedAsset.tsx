import { X } from 'lucide-react'
import { AssetTypeTag, ButtonLink, ConditionBadge } from '@/shared/components/ui'
import { formatDate } from '@/shared/format'
import { paths } from '@/shared/paths'
import type { Asset } from '@/shared/types'

export function SelectedAsset({ asset, onClose }: { asset: Asset; onClose: () => void }) {
  return (
    <div className="absolute inset-x-3 bottom-8 z-10 rounded-lg border border-line bg-white p-4 shadow-lg sm:right-auto sm:w-80">
      <div className="flex items-start justify-between gap-2">
        <h2 className="font-semibold">{asset.name}</h2>
        <button type="button" aria-label="Close" onClick={onClose} className="-mt-2 -mr-2 grid size-11 shrink-0 place-items-center text-muted hover:text-ink"><X size={18} aria-hidden /></button>
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-3"><AssetTypeTag type={asset.type} /><ConditionBadge condition={asset.condition} /></div>
      <p className="mt-2 text-sm text-muted">{asset.panchayat}. Last inspected {formatDate(asset.lastInspectedOn)}.</p>
      <ButtonLink to={paths.asset(asset.id)} className="mt-3 w-full">Open passport</ButtonLink>
    </div>
  )
}
