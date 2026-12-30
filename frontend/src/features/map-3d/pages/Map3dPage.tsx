import type { Map as MapLibreMap } from 'maplibre-gl'
import { Moon, RotateCw, Sun, Sunset, X, type LucideIcon } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { AssetTypeTag, Button, ButtonLink, ConditionBadge, cx, Field, Loaded, Page, Select } from '@/shared/components/ui'
import { useApi } from '@/shared/hooks/useApi'
import { ConditionKey } from '@/shared/map/ConditionKey'
import { MapContainer, type MapView } from '@/shared/map/MapContainer'
import { paths } from '@/shared/paths'
import type { AssetType } from '@/shared/types'
import { getModels, type AssetModel } from '../api'
import type { TimeOfDay } from '../components/materials'
import { createModelLayer, MODEL_ZOOM } from '../components/modelLayer'
import { bestView } from '../components/models'
import { sizeNote } from '../components/sizes'

const closeUp: Record<AssetType, number> = { tank: 20.5, building: 20.3, pond: 19, streetlight: 21.1, road: 20.8, drain: 22 }
const times: { id: TimeOfDay; label: string; icon: LucideIcon }[] = [
  { id: 'day', label: 'Day', icon: Sun }, { id: 'evening', label: 'Evening', icon: Sunset }, { id: 'night', label: 'Night', icon: Moon },
]
/** A phone's map is smaller, so it stands a little further back. */
const viewOf = (m: AssetModel) => ({ center: [m.lng, m.lat] as [number, number], zoom: closeUp[m.type] - (window.innerWidth < 768 ? 0.7 : 0), pitch: m.type === 'drain' ? 60 : 71, bearing: bestView(m) })

export function Map3dPage() {
  return (
    <Loaded result={useApi('models', getModels)}>
      {(models) => models.length ? <ModelMap models={models} /> : <Page title="3D map"><p>There are no assets in your area yet.</p><ButtonLink to={paths.map}>Open the asset map</ButtonLink></Page>}
    </Loaded>
  )
}

function ModelMap({ models }: { models: AssetModel[] }) {
  const navigate = useNavigate()
  const map = useRef<MapLibreMap | null>(null)
  const scene = useRef<ReturnType<typeof createModelLayer> | null>(null)
  const [first] = useState(() => models.find((m) => m.type === 'tank') ?? models[0])
  const [selected, setSelected] = useState<AssetModel | null>(first)
  const chosen = useRef<string | null>(first.assetId)
  const [view] = useState<MapView>(() => viewOf(first))
  const [far, setFar] = useState(false)
  const [time, setTime] = useState<TimeOfDay>('day')
  const [turning, setTurning] = useState(false)
  const pins = useMemo(() => (far ? models.map((m) => ({ ...m, id: m.assetId })) : undefined), [far, models])
  const panchayats = useMemo(() => [...new Set(models.map((m) => m.panchayat))].sort(), [models])

  function choose(id: string | null, fly = true) {
    const model = models.find((m) => m.assetId === id) ?? null
    chosen.current = model?.assetId ?? null
    setSelected(model)
    if (!model || !fly) return
    setTurning(false)
    map.current?.flyTo({ ...viewOf(model), speed: 1.6, maxDuration: 5000 })
  }

  function addModels(m: MapLibreMap) {
    map.current = m
    const made = createModelLayer(models, [first.lng, first.lat])
    scene.current = made
    // Leaves room above the ground point, because models stand up from it.
    // On a phone the card covers the lower part.
    const tall = m.getContainer().clientHeight
    m.setPadding(window.innerWidth < 640 ? { top: tall * 0.24, bottom: 200, left: 0, right: 0 } : { top: tall * 0.3, bottom: 0, left: 0, right: 0 })
    m.addLayer(made.layer)
    made.setTime('day')
    m.on('zoom', () => setFar(m.getZoom() < MODEL_ZOOM))
    m.on('click', (e) => {
      const id = made.pick(e.point)
      // The first tap shows what it is. A second tap opens its passport.
      if (id && id === chosen.current) navigate(paths.asset(id))
      else if (id) choose(id)
    })
    if (window.matchMedia('(hover: hover)').matches) {
      m.on('mousemove', (e) => {
        if (!m.isMoving()) m.getCanvas().style.cursor = made.pick(e.point) ? 'pointer' : ''
      })
    }
    for (const event of ['mousedown', 'touchstart', 'wheel'] as const) m.on(event, () => setTurning(false))
    return () => {
      map.current = null
      scene.current = null
    }
  }

  // Slowly walks around the selected asset.
  useEffect(() => {
    if (!turning) return
    let frame = 0
    let last = performance.now()
    const step = (now: number) => {
      const m = map.current
      if (m) m.setBearing(m.getBearing() + Math.min(100, now - last) * 0.011)
      last = now
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [turning])

  function changeTime(next: TimeOfDay) {
    setTime(next)
    scene.current?.setTime(next)
  }

  return (
    <div className="flex h-full flex-col md:flex-row">
      <aside className="shrink-0 space-y-4 border-line bg-white p-4 max-md:border-b max-md:py-3 md:w-80 md:overflow-y-auto md:border-r">
        <h1 className="text-xl font-bold max-md:sr-only">3D map</h1>
        <Field label="Go to asset">
          <Select value={selected?.assetId ?? ''} onChange={(e) => choose(e.target.value)}>
            <option value="" disabled>Choose an asset</option>
            {panchayats.map((p) => (
              <optgroup key={p} label={p}>
                {models.filter((m) => m.panchayat === p).map((m) => <option key={m.assetId} value={m.assetId}>{m.name}</option>)}
              </optgroup>
            ))}
          </Select>
        </Field>
        <div className="space-y-3 max-md:hidden">
          <ConditionKey notInspected />
          <p className="text-sm text-muted">The coloured line on the ground shows the condition.</p>
          <p className="text-sm text-muted">Click a model to select it, and click it again to open its passport. Hold the right mouse button, or use two fingers, to turn and tilt.</p>
          <p className="text-sm text-muted">Models are drawn by the app in real size. They are not scans or photos: details, trees and grass are only decoration, and no damage is shown.</p>
        </div>
      </aside>
      <MapContainer className="min-h-0 flex-1" view={view} pins={pins} onPinClick={(p) => choose(p.assetId)} onReady={addModels} smooth>
        <div className="absolute top-3 left-3 z-10 flex gap-2">
          <div role="group" aria-label="Time of day" className="flex overflow-hidden rounded-md border border-line bg-white shadow-md">
            {times.map(({ id, label, icon: Icon }) => (
              <button key={id} type="button" aria-label={label} title={label} aria-pressed={time === id} onClick={() => changeTime(id)} className={cx('grid size-11 place-items-center', time === id ? 'bg-brand text-white' : 'text-ink hover:bg-brand-soft')}>
                <Icon size={18} aria-hidden />
              </button>
            ))}
          </div>
          <button type="button" aria-label="Turn around the asset" title="Turn around the asset" aria-pressed={turning} onClick={() => setTurning(!turning)} className={cx('grid size-11 place-items-center rounded-md border border-line shadow-md', turning ? 'bg-brand text-white' : 'bg-white text-ink hover:bg-brand-soft')}>
            <RotateCw size={18} aria-hidden />
          </button>
        </div>
        {selected && (
          <section aria-label="Selected asset" className="absolute inset-x-3 bottom-8 z-10 rounded-lg border border-line bg-white p-3 shadow-lg sm:right-auto sm:w-80 sm:p-4">
            <div className="flex items-start justify-between gap-2">
              <h2 className="font-semibold wrap-anywhere">{selected.name}</h2>
              <button type="button" aria-label="Close" onClick={() => choose(null)} className="-mt-2 -mr-2 grid size-11 shrink-0 place-items-center text-muted hover:text-ink"><X size={18} aria-hidden /></button>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <AssetTypeTag type={selected.type} />
              {selected.condition ? <ConditionBadge condition={selected.condition} /> : <span className="text-sm text-muted">Not inspected</span>}
            </div>
            <p className="mt-2 text-sm text-muted">{sizeNote(selected)}</p>
            <div className="mt-3 flex gap-2">
              <ButtonLink to={paths.asset(selected.assetId)} className="flex-1">Open passport</ButtonLink>
              <Button variant="secondary" onClick={() => choose(selected.assetId)}>Go there</Button>
            </div>
          </section>
        )}
      </MapContainer>
    </div>
  )
}
