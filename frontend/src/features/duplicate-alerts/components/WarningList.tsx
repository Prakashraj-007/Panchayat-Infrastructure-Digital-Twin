import { useMemo } from 'react'
import { TriangleAlert } from 'lucide-react'
import { ButtonLink } from '@/shared/components/ui'
import { formatDate } from '@/shared/format'
import { MapContainer } from '@/shared/map/MapContainer'
import { paths } from '@/shared/paths'
import type { LngLat } from '@/shared/types'
import type { OverlapWarning } from '../api'

export function WarningList({ warnings }: { warnings: OverlapWarning[] }) {
  const pins = useMemo(() => warnings.map((w) => w.asset), [warnings])
  const fitTo = useMemo(() => pins.map((a): LngLat => [a.lng, a.lat]), [pins])
  return (
    <div className="space-y-4">
      <MapContainer className="h-56 rounded-md" pins={pins} fitTo={fitTo} />
      <ul className="divide-y divide-line">
        {warnings.map((w) => (
          <li key={w.id} className="space-y-2 py-4 last:pb-0">
            <p className="flex items-center gap-2 text-sm font-semibold"><TriangleAlert size={16} aria-hidden /> {w.strength}</p>
            <p><span className="font-semibold">{w.existingWork}</span>, {w.asset.name}, started {formatDate(w.workDate)}. {w.distanceM === 0 ? 'Same place.' : `${w.distanceM} m away.`}</p>
            <ul className="list-disc pl-5 text-sm text-muted">{w.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
            <ButtonLink variant="secondary" to={`${paths.asset(w.asset.id)}?tab=history`}>See work history</ButtonLink>
          </li>
        ))}
      </ul>
    </div>
  )
}
