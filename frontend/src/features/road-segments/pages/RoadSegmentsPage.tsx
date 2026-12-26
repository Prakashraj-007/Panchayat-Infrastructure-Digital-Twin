import { useMemo, useState } from 'react'
import { ButtonLink, ConditionBadge, Field, Loaded, Select } from '@/shared/components/ui'
import { useApi } from '@/shared/hooks/useApi'
import { ConditionKey } from '@/shared/map/ConditionKey'
import { MapContainer } from '@/shared/map/MapContainer'
import { paths } from '@/shared/paths'
import { getRoads, type SegmentedRoad } from '../api'
import { toSegmentLayer } from '../components/segmentLayer'

export function RoadSegmentsPage() {
  return <Loaded result={useApi('roads', getRoads)}>{(roads) => <Segments roads={roads} />}</Loaded>
}

function Segments({ roads }: { roads: SegmentedRoad[] }) {
  const [roadId, setRoadId] = useState(roads[0].assetId)
  const [segmentId, setSegmentId] = useState('')
  const road = roads.find((r) => r.assetId === roadId)!
  const layers = useMemo(() => [toSegmentLayer(roads, segmentId)], [roads, segmentId])
  const fitTo = useMemo(() => road.segments.flatMap((s) => s.line), [road])

  function selectOnMap(_layer: string, properties: Record<string, unknown>) {
    const id = String(properties.id)
    const owner = roads.find((r) => r.segments.some((s) => s.id === id))
    if (owner) setRoadId(owner.assetId)
    setSegmentId(id)
  }

  return (
    <div className="flex h-full flex-col md:flex-row">
      <aside className="shrink-0 space-y-4 border-line bg-white p-4 max-md:order-2 max-md:h-1/2 max-md:overflow-y-auto max-md:border-t md:w-88 md:overflow-y-auto md:border-r">
        <h1 className="text-xl font-bold">Road segments</h1>
        <Field label="Road">
          <Select value={roadId} onChange={(e) => { setRoadId(e.target.value); setSegmentId('') }}>
            {roads.map((r) => <option key={r.assetId} value={r.assetId}>{r.name}</option>)}
          </Select>
        </Field>
        <ConditionKey />
        <ol className="divide-y divide-line border-y border-line">
          {road.segments.map((s) => (
            <li key={s.id}>
              <button type="button" aria-pressed={s.id === segmentId} onClick={() => setSegmentId(s.id === segmentId ? '' : s.id)} className="flex w-full items-center justify-between gap-3 px-2 py-3 text-left hover:bg-paper aria-pressed:bg-brand-soft">
                <span>
                  <span className="block font-semibold tabular-nums">{s.fromM} to {s.toM} m</span>
                  <span className="block text-sm text-muted">{s.finding}</span>
                </span>
                <ConditionBadge condition={s.condition} />
              </button>
            </li>
          ))}
        </ol>
        <ButtonLink variant="secondary" to={paths.asset(roadId)} className="w-full">Open road passport</ButtonLink>
      </aside>
      <MapContainer className="min-h-0 flex-1" layers={layers} fitTo={fitTo} onLayerClick={selectOnMap} />
    </div>
  )
}
