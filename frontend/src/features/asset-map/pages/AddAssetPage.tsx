import { LocateFixed, Undo2 } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { useNotSaved } from '@/shared/components/Toast'
import { ActionError, Button, ButtonLink, Field, Input, Loaded, Page, Panel, Select } from '@/shared/components/ui'
import { useApi } from '@/shared/hooks/useApi'
import { assetTypeLabel, assetTypes } from '@/shared/labels'
import { MapContainer } from '@/shared/map/MapContainer'
import { paths } from '@/shared/paths'
import type { AssetType, LngLat } from '@/shared/types'
import { addAsset, getPanchayats, usesSampleData, type Junction, type NewAssetSaved, type Panchayat, type RoadPath } from '../api'
import { RoadChoices, usualCuts } from '../components/RoadChoices'
import { drawingLayer, junctionLayer, pointsNeeded } from '../components/shapes'
import { sizeFields } from '../components/sizeFields'
import { useRoadPath } from '../components/useRoadPath'
import { straightPath } from '../straightPath'

/** Suggested days between routine inspections, from docs/FEATURES.md. */
const usualInterval: Record<AssetType, number> = { road: 90, tank: 28, drain: 90, building: 180, pond: 90, streetlight: 90 }

const howToMark = (type: AssetType) => {
  if (type === 'pond') return 'Tap the map at each corner of the pond, in order. At least 3 points.'
  if (type === 'road') return 'Tap the start of the road, then its end. The line follows every bend. If it takes another road, tap Remove last point and tap once in the middle first.'
  if (type === 'drain') return 'Tap the map along the drain, from one end to the other. At least 2 points.'
  return 'Stand next to the asset and use GPS, or tap the map.'
}

export function AddAssetPage() {
  const result = useApi('panchayats', getPanchayats)
  const [saved, setSaved] = useState<NewAssetSaved | null>(null)
  return (
    <Page title="Add asset" intro="Choose the type, mark where it is, then fill in the basics.">
      {saved ? (
        <Panel title={saved.ids.length > 1 ? `${saved.ids.length} assets saved` : 'Asset saved'}>
          <p role="status">{saved.ids.length > 1 ? 'The asset IDs are' : 'The asset ID is'} <strong>{saved.ids.join(', ')}</strong>. {saved.segments > 0 && `Split into ${saved.segments} segments of about 200 m. `}{saved.verified ? 'It is now on the map.' : "It is on the map, waiting for an officer's approval."}</p>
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
  const [follow, setFollow] = useState(true)
  const [separate, setSeparate] = useState(false)
  const [chosen, setChosen] = useState<{ path: RoadPath; cuts: number[] } | null>(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const notSaved = useNotSaved()

  const needed = pointsNeeded(type)
  // One point is enough for a tank, building or streetlight, so the newest one is used.
  const marked = useMemo(() => (needed === 1 ? points.slice(-1) : points), [needed, points])
  const isRoad = type === 'road'
  const { path, fitting, error: pathError } = useRoadPath(marked, isRoad && follow)
  // The junctions chosen for one line are not used for another.
  const cuts = useMemo(() => (chosen?.path === path ? chosen.cuts : usualCuts(path.junctions)), [chosen, path])
  const separating = isRoad && separate && path.junctions.length > 0
  const layers = useMemo(
    () => [drawingLayer(type, marked, isRoad ? path.line : marked), ...(separating ? [junctionLayer(path.line, path.junctions, cuts)] : [])],
    [type, marked, isRoad, path, separating, cuts],
  )
  const fitTo = useMemo(() => (gpsPoint ? [gpsPoint] : undefined), [gpsPoint])
  const addPoint = (point: LngLat) => setPoints((all) => [...(needed === 1 ? [] : all), point])
  const toggleCut = (index: number) => setChosen({ path, cuts: cuts.includes(index) ? cuts.filter((c) => c !== index) : [...cuts, index] })

  /** While the road is being separated, a tap chooses the nearest junction and never changes the line. */
  function tapMap(point: LngLat) {
    if (!separating) return addPoint(point)
    const away = (j: Junction) => straightPath([point, path.line[j.index]]).lengthM
    const nearest = path.junctions.reduce((a, b) => (away(b) < away(a) ? b : a))
    if (away(nearest) <= 60) toggleCut(nearest.index)
  }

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
    if (fitting) return setError('Wait a moment: the line is being fitted to the road.')
    if (separating && cuts.length === 0) return setError('Choose at least one junction, or save the road as one asset.')
    const form = new FormData(e.currentTarget)
    setBusy(true)
    setError('')
    try {
      const saved = await addAsset({
        name: String(form.get('name')),
        type,
        panchayatId: String(form.get('panchayat')),
        points: isRoad ? path.line : marked,
        cutAt: separating ? cuts : [],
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
        <MapContainer className="h-72 rounded-md" layers={layers} fitTo={fitTo} onMapClick={tapMap} />
        <div className="mt-2 flex min-h-11 flex-wrap items-center justify-between gap-2">
          <p className="text-sm tabular-nums">
            {marked.length === 0 ? 'No position yet' : needed === 1 ? `${marked[0][1].toFixed(5)} N, ${marked[0][0].toFixed(5)} E` : `${marked.length} ${marked.length === 1 ? 'point' : 'points'} marked${isRoad && marked.length > 1 && !fitting ? `. Road length ${path.lengthM.toLocaleString()} m` : ''}`}
          </p>
          {marked.length > 0 && <Button variant="secondary" onClick={() => setPoints(marked.slice(0, -1))}><Undo2 size={18} aria-hidden /> Remove last point</Button>}
        </div>
        {isRoad && (
          <>
            <label className="flex min-h-11 cursor-pointer items-center gap-3">
              <input type="checkbox" className="size-5 accent-brand" checked={follow} onChange={(e) => setFollow(e.target.checked)} />
              <span>Follow the road on the map <span className="text-sm text-muted">(switch off for a road the map does not show)</span></span>
            </label>
            <p role="status" className="text-sm text-muted">
              {fitting ? 'Fitting the line to the road…' : pathError ? `${pathError} Straight lines are used for now.` : usesSampleData && follow && marked.length > 1 ? 'Sample data uses straight lines.' : ''}
            </p>
            {marked.length > 1 && !fitting && <RoadChoices path={path} separate={separate} cuts={cuts} onSeparate={setSeparate} onToggle={toggleCut} />}
            {marked.length > 1 && !fitting && <p className="mt-3 text-sm text-muted">The app splits each road into 200 m segments by itself, for inspections.</p>}
          </>
        )}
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
