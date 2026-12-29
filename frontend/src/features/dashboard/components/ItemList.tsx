import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { ConditionBadge } from '@/shared/components/ui'
import { paths } from '@/shared/paths'
import type { ListItem } from '../api'

/** Each row opens the asset's passport. */
export function ItemList({ items }: { items: ListItem[] }) {
  return (
    <ul className="divide-y divide-line">
      {items.map((i) => (
        <li key={i.id}>
          <Link to={paths.asset(i.assetId)} className="flex items-center justify-between gap-3 py-2.5 hover:text-brand">
            <span className="min-w-0"><span className="block font-semibold wrap-anywhere">{i.assetName}</span><span className="block text-sm text-muted">{i.detail}</span></span>
            <span className="flex shrink-0 items-center gap-2">
              {i.condition ? <ConditionBadge condition={i.condition} /> : <span className="text-sm text-muted">Not inspected</span>}
              <ChevronRight size={18} className="text-muted" aria-hidden />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
