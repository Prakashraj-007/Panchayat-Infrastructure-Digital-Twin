import { TriangleAlert } from 'lucide-react'
import { formatDate, formatRupees } from '../format'
import { paths } from '../paths'
import type { Overlap } from '../types'
import { ButtonLink } from './ui'

export function OverlapItem({ overlap: o }: { overlap: Overlap }) {
  const facts = [o.workDate && formatDate(o.workDate), o.cost !== null && formatRupees(o.cost)].filter(Boolean)
  return (
    <div className="space-y-2">
      <p className="flex items-center gap-2 text-sm font-semibold"><TriangleAlert size={16} aria-hidden /> {o.strength}</p>
      <p><span className="font-semibold">{o.existingWork}</span>, {o.asset.name}.{facts.length > 0 && ` ${facts.join(', ')}.`}</p>
      <ul className="list-disc pl-5 text-sm text-muted">{o.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
      <ButtonLink variant="secondary" to={`${paths.asset(o.asset.id)}?tab=history`}>See work history</ButtonLink>
    </div>
  )
}

export function OverlapList({ overlaps }: { overlaps: Overlap[] }) {
  return (
    <ul className="divide-y divide-line">
      {overlaps.map((o) => <li key={o.id} className="py-4 first:pt-0 last:pb-0"><OverlapItem overlap={o} /></li>)}
    </ul>
  )
}
