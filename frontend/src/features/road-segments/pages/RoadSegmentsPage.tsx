import { useMemo, useState } from 'react'
import { ActionError, Button, ButtonLink, ConditionBadge, Field, Loaded, Select } from '@/shared/components/ui'
import { formatDate } from '@/shared/format'
import { useApi } from '@/shared/hooks/useApi'
import { ConditionKey } from '@/shared/map/ConditionKey'
import { MapContainer } from '@/shared/map/MapContainer'
import { paths } from '@/shared/paths'
import { getRoads, splitRoad, type SegmentedRoad } from '../api'
import { toSegmentLayer } from '../components/segmentLayer'

export function RoadSegmentsPage() {
  const [reload, setReload] = useState(0)
  const result = useApi(`roads:${reload}`, getRoads)
  return (
    <Loaded result={result}>
      {(roads) =>
        roads.length === 0 ? (
          <div className="p-6">
            <h1 className="text-xl font-bold">Road segments</h1>
            <p className="mt-2 text-muted">No roads found in your area.</p>
          </div>
        ) : (
          <Segments roads={roads} onChanged={() => setReload((n) => n + 1)} />
        )
      }
    </Loaded>
  )
}

function Segments({ roads, onChanged }: { roads: SegmentedRoad[]; onChanged: () => void }) {
  const [roadId, setRoadId] = useState(roads[0].assetId)
  const [segmentId, setSegmentId] = useState('')
  const [splitting, setSplitting] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const road = roads.find((r) => r.assetId === roadId) ?? roads[0]
  const selectedSegment = road.segments.find((s) => s.id === segmentId) ?? null
  const layers = useMemo(() => [toSegmentLayer(roads, segmentId)], [roads, segmentId])
  const fitTo = useMemo(
    () => (road.segments.length > 0 ? road.segments.flatMap((s) => s.line) : road.line),
    [road],
  )

  function selectOnMap(_layer: string, properties: Record<string, unknown>) {
    const id = String(properties.id)
    const owner = roads.find((r) => r.segments.some((s) => s.id === id) || r.assetId === id)
    if (owner) setRoadId(owner.assetId)
    setSegmentId(owner?.segments.some((s) => s.id === id) ? id : '')
  }

  async function handleSplit() {
    setSplitting(true)
    setError('')
    setMessage('')
    try {
      const res = await splitRoad(road.assetId)
      if (res.created > 0) {
        setMessage(`Created ${res.created} segment${res.created === 1 ? '' : 's'}.`)
        onChanged()
      } else if (res.total > 0) {
        setMessage(`This road already has ${res.total} segment${res.total === 1 ? '' : 's'}. No duplicates created.`)
      } else {
        setMessage('Prototype mode: splitting is not saved.')
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not split this road. Try again.')
    } finally {
      setSplitting(false)
    }
  }

  return (
    <div className="flex h-full flex-col md:flex-row">
      <aside className="shrink-0 space-y-4 border-line bg-white p-4 max-md:order-2 max-md:h-1/2 max-md:overflow-y-auto max-md:border-t md:w-88 md:overflow-y-auto md:border-r">
        <h1 className="text-xl font-bold">Road segments</h1>
        <Field label="Road">
          <Select
            value={road.assetId}
            onChange={(e) => {
              setRoadId(e.target.value)
              setSegmentId('')
              setMessage('')
              setError('')
            }}
          >
            {roads.map((r) => <option key={r.assetId} value={r.assetId}>{r.name}</option>)}
          </Select>
        </Field>
        <p className="text-sm text-muted">
          {road.panchayat && `${road.panchayat} • `}{road.lengthM.toLocaleString()} m • {road.segments.length} segment{road.segments.length === 1 ? '' : 's'}
        </p>
        <ConditionKey />
        {road.segments.length === 0 ? (
          <div className="space-y-3 rounded-md border border-line bg-paper p-3">
            <p className="text-sm text-muted">This road has not been split into 200 m segments yet.</p>
            <Button type="button" onClick={handleSplit} disabled={splitting} className="w-full">
              {splitting ? 'Splitting road…' : 'Split into 200 m segments'}
            </Button>
          </div>
        ) : (
          <ol className="divide-y divide-line border-y border-line">
            {road.segments.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  aria-pressed={s.id === segmentId}
                  onClick={() => setSegmentId(s.id === segmentId ? '' : s.id)}
                  className="flex w-full items-center justify-between gap-3 px-2 py-3 text-left hover:bg-paper aria-pressed:bg-brand-soft"
                >
                  <span className="min-w-0">
                    <span className="block font-semibold tabular-nums">{s.fromM} to {s.toM} m</span>
                    <span className="block text-sm text-muted">{s.finding}</span>
                  </span>
                  {s.condition ? (
                    <ConditionBadge condition={s.condition} />
                  ) : (
                    <span className="whitespace-nowrap text-sm text-muted">Not inspected</span>
                  )}
                </button>
              </li>
            ))}
          </ol>
        )}
        {message && <p role="status" className="rounded-md bg-brand-soft p-3 text-sm text-brand-dark">{message}</p>}
        <ActionError message={error} />
        {selectedSegment && (
          <section className="space-y-2 rounded-md border border-line bg-paper p-3">
            <h2 className="text-sm font-semibold">{selectedSegment.id} history</h2>
            {selectedSegment.history.length === 0 ? (
              <p className="text-sm text-muted">No inspections or works recorded for this segment yet.</p>
            ) : (
              <ul className="space-y-2">
                {selectedSegment.history.map((item, idx) => (
                  <li key={`${item.kind}-${idx}`} className="text-sm">
                    <p className="font-medium">{item.title}</p>
                    <p className="text-muted">
                      {item.date ? `${formatDate(item.date)} • ` : ''}{item.detail}
                    </p>
                  </li>
                ))}
              </ul>
            )}
            <ButtonLink variant="secondary" to={paths.asset(selectedSegment.id)} className="w-full">
              Open segment passport
            </ButtonLink>
          </section>
        )}
        <ButtonLink variant="secondary" to={paths.asset(road.assetId)} className="w-full">Open road passport</ButtonLink>
      </aside>
      <MapContainer className="min-h-0 flex-1" layers={layers} fitTo={fitTo} onLayerClick={selectOnMap} />
    </div>
  )
}
