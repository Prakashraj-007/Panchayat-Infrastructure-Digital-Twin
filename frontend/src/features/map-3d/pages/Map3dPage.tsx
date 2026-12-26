import type { Map as MapLibreMap } from 'maplibre-gl'
import { useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { AssetTypeTag, ButtonLink, Field, Loaded, Select } from '@/shared/components/ui'
import { useApi } from '@/shared/hooks/useApi'
import { ConditionKey } from '@/shared/map/ConditionKey'
import { MapContainer, type MapView } from '@/shared/map/MapContainer'
import { paths } from '@/shared/paths'
import { getModels, type AssetModel } from '../api'
import { createModelLayer } from '../components/modelLayer'

export function Map3dPage() {
  return <Loaded result={useApi('models', getModels)}>{(models) => <ModelMap models={models} />}</Loaded>
}

function ModelMap({ models }: { models: AssetModel[] }) {
  const navigate = useNavigate()
  const map = useRef<MapLibreMap | null>(null)
  const [selected, setSelected] = useState(models[0])
  const [view] = useState<MapView>({ center: [selected.lng, selected.lat], zoom: 17.5, pitch: 58, bearing: -20 })
  const panchayats = [...new Set(models.map((m) => m.panchayat))]

  function addModels(m: MapLibreMap) {
    map.current = m
    const { layer, pick } = createModelLayer(models, selected)
    m.addLayer(layer)
    m.on('click', (e) => {
      const id = pick(e.point)
      if (id) navigate(paths.asset(id))
    })
    m.on('mousemove', (e) => {
      m.getCanvas().style.cursor = pick(e.point) ? 'pointer' : ''
    })
    return () => {
      map.current = null
    }
  }

  function goTo(id: string) {
    const model = models.find((m) => m.assetId === id)!
    setSelected(model)
    map.current?.flyTo({ center: [model.lng, model.lat], zoom: 17.8, pitch: 58 })
  }

  return (
    <div className="flex h-full flex-col md:flex-row">
      <aside className="shrink-0 space-y-4 border-line bg-white p-4 max-md:border-b md:w-80 md:overflow-y-auto md:border-r">
        <h1 className="text-xl font-bold">3D map</h1>
        <Field label="Go to asset">
          <Select value={selected.assetId} onChange={(e) => goTo(e.target.value)}>
            {panchayats.map((p) => (
              <optgroup key={p} label={p}>
                {models.filter((m) => m.panchayat === p).map((m) => <option key={m.assetId} value={m.assetId}>{m.name}</option>)}
              </optgroup>
            ))}
          </Select>
        </Field>
        <div className="flex items-center justify-between gap-3">
          <AssetTypeTag type={selected.type} />
          <ButtonLink variant="secondary" to={paths.asset(selected.assetId)}>Open passport</ButtonLink>
        </div>
        <div className="space-y-3 max-md:hidden">
          <p className="text-sm text-muted">Click a model to open its passport. Hold the right mouse button, or use two fingers, to turn and tilt.</p>
          <p className="text-sm text-muted">Shapes are standard models, drawn larger than life so they are easy to see. The ring shows overall condition.</p>
          <ConditionKey />
        </div>
      </aside>
      <MapContainer className="min-h-0 flex-1" view={view} onReady={addModels} />
    </div>
  )
}
