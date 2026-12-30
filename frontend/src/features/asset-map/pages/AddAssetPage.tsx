import { LocateFixed, Undo2 } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { useNotSaved } from '@/shared/components/Toast'
import { ActionError, Button, ButtonLink, Field, Input, Loaded, Page, Panel, Select } from '@/shared/components/ui'
import { useApi } from '@/shared/hooks/useApi'
import { assetTypeLabel, assetTypes } from '@/shared/labels'
import { MapContainer } from '@/shared/map/MapContainer'
import { paths } from '@/shared/paths'
import type { AssetType, LngLat } from '@/shared/types'
import { addAsset, getPanchayats, type NewAssetSaved, type Panchayat } from '../api'
import { drawingLayer, pointsNeeded } from '../components/shapes'
import { sizeFields } from '../components/sizeFields'

/** Suggested days between routine inspections, from docs/FEATURES.md. */
const usualInterval: Record<AssetType, number> = { road: 90, tank: 28, drain: 90, building: 180, pond: 90, streetlight: 90 }

const howToMark = (type: AssetType) => {
  if (type === 'pond') return 'Tap the map at each corner of the pond, in order. At least 3 points.'
  if (type === 'road' || type === 'drain') return `Tap the map along the ${type}, from one end to the other. At least 2 points.`
  return 'Stand next to the asset and use GPS, or tap the map.'
}

export function AddAssetPage() {
  const result = useApi('panchayats', getPanchayats)
  const [saved, setSaved] = useState<NewAssetSaved | null>(null)
  return (
    <Page title="Add asset" intro="Choose the type, mark where it is, then fill in the basics.">
      {saved ? (
        <Panel title="Asset saved">
          <p role="status">The asset ID is <strong>{saved.id}</strong>. {saved.verified ? 'It is now on the map.' : "It is on the map, waiting for an officer's approval."}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <ButtonLink to={paths.map}>Open the map</ButtonLink>
            <ButtonLink to={paths.asset(saved.id)} variant="secondary">Open passport</ButtonLink>
            <Button variant="secondary" onClick={() => setSaved(null)}>Add another</Button>
          </div>
        </Panel>
      ) : (
        <Loaded result={result}>{(panchayats) => <AddAssetForm panchayats={panchayats} onSaved={setSaved} />}</Loaded>
      )}
    </Page>
  )
}

function AddAssetForm({ panchayats, onSaved }: { panchayats: Panchayat[]; onSaved: (saved: NewAssetSaved) => void }) {
  const [type, setType] = useState<AssetType>('road')
  const [every, setEvery] = useState(String(usualInterval.road))
  const [points, setPoints] = useState<LngLat[]>([])
  const [gpsPoint, setGpsPoint] = useState<LngLat | null>(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const notSaved = useNotSaved()

  const needed = pointsNeeded(type)
  // One point is enough for a tank, building or streetlight, so the newest one is used.
  const marked = useMemo(() => (needed === 1 ? points.slice(-1) : points), [needed, points])
  const layers = useMemo(() => [drawingLayer(type, marked)], [type, marked])
  const fitTo = useMemo(() => (gpsPoint ? [gpsPoint] : undefined), [gpsPoint])
  const addPoint = (point: LngLat) => setPoints((all) => [...all, point])

  function changeType(next: AssetType) {
    setType(next)
    setEvery(String(usualInterval[next]))
    setPoints(marked)
  }

  function useGps() {
    if (!navigator.geolocation) return setMessage('This device has no GPS. Tap the map instead.')
    setMessage('Finding your position…')
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const point: LngLat = [coords.longitude, coords.latitude]
        addPoint(point)
        setGpsPoint(point)
        setMessage(`Position found, accurate to about ${Math.round(coords.accuracy)} m.`)
      },
      () => setMessage('Position not available. Allow location access, or tap the map.'),
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (marked.length < needed) return setError(needed === 1 ? 'Mark the position first: use GPS or tap the map.' : `Mark at least ${needed} points on the map first.`)
    const form = new FormData(e.currentTarget)
    setBusy(true)
    setError('')
    try {
      const saved = await addAsset({
        name: String(form.get('name')),
        type,
        panchayatId: String(form.get('panchayat')),
        points: marked,
        inspectionEveryDays: every ? Number(every) : null,
        sizes: Object.fromEntries(sizeFields[type].filter((f) => form.get(f.key)).map((f) => [f.key, Number(form.get(f.key))])),
      })
      if (saved.saved) onSaved(saved)
      else notSaved('The new asset was not added.')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The asset was not saved. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-6 lg:grid-cols-2">
      <Panel title="Position">
        <div className="mb-3">
          <Field label="Type">
            <Select value={type} onChange={(e) => changeType(e.target.value as AssetType)}>
              {assetTypes.map((t) => <option key={t} value={t}>{assetTypeLabel[t]}</option>)}
            </Select>
          </Field>
        </div>
        <Button variant="secondary" onClick={useGps} className="w-full">
          <LocateFixed size={18} aria-hidden /> {needed === 1 ? 'Use my GPS position' : 'Add a point at my GPS position'}
        </Button>
        <p className="mt-3 text-sm text-muted">{howToMark(type)}</p>
        <p role="status" className="mb-3 min-h-6 text-sm text-muted">{message}</p>
        <MapContainer className="h-72 rounded-md" layers={layers} fitTo={fitTo} onMapClick={addPoint} />
        <div className="mt-2 flex min-h-11 flex-wrap items-center justify-between gap-2">
          <p className="text-sm tabular-nums">
            {marked.length === 0 ? 'No position yet' : needed === 1 ? `${marked[0][1].toFixed(5)} N, ${marked[0][0].toFixed(5)} E` : `${marked.length} ${marked.length === 1 ? 'point' : 'points'} marked`}
          </p>
          {marked.length > 0 && <Button variant="secondary" onClick={() => setPoints(marked.slice(0, -1))}><Undo2 size={18} aria-hidden /> Remove last point</Button>}
        </div>
      </Panel>
      <Panel title="Basics" className="space-y-4">
        <Field label="Asset name"><Input name="name" required maxLength={200} pattern=".*\S.*" placeholder="Example: Market street drain" /></Field>
        <Field label="Panchayat">
          <Select name="panchayat" required defaultValue={panchayats.length === 1 ? panchayats[0].id : ''}>
            <option value="" disabled>Choose a panchayat</option>
            {panchayats.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.block})</option>)}
          </Select>
        </Field>
        <fieldset key={type} className="space-y-3">
          <legend className="font-semibold">Size, if you know it</legend>
          <p className="text-sm text-muted">The 3D map draws the asset in this size. Leave a box empty if you are not sure.</p>
          <div className="grid items-end gap-4 sm:grid-cols-2">
            {sizeFields[type].map((f) => (
              <Field key={f.key} label={f.label}>
                <Input name={f.key} type="number" min={f.min} max={f.max} step={f.step} inputMode="decimal" placeholder={`Example: ${f.example}`} />
              </Field>
            ))}
          </div>
        </fieldset>
        <Field label="Days between routine inspections" hint="The usual number for this type is filled in. Leave it empty for no routine inspections.">
          <Input type="number" min={1} max={3650} step={1} inputMode="numeric" value={every} onChange={(e) => setEvery(e.target.value)} />
        </Field>
        <p className="text-sm text-muted">The condition is set by the first inspection.</p>
        <ActionError message={error} />
        <div className="flex flex-wrap gap-2 pt-2">
          <Button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Add asset'}</Button>
          <ButtonLink to={paths.map} variant="secondary">Cancel</ButtonLink>
        </div>
      </Panel>
    </form>
  )
}
