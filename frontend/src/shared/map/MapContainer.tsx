import { GeolocateControl, Map as MapLibreMap, Marker, NavigationControl, setWorkerUrl, type StyleSpecification } from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { cx } from '../components/ui'
import { assetTypeIcon, assetTypeLabel, conditionColor, conditionLabel, conditions, notInspectedColor } from '../labels'
import type { LngLat, MapLayer, MapPin } from '../types'

setWorkerUrl(workerUrl)

const osmStyle: StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: 'raster',
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      tileSize: 256,
      maxzoom: 19,
      attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>',
    },
  },
  layers: [
    { id: 'ground', type: 'background', paint: { 'background-color': '#e6ebe6' } },
    { id: 'osm', type: 'raster', source: 'osm', paint: { 'raster-saturation': -0.35 } },
  ],
}

export interface MapView {
  center: LngLat
  zoom: number
  pitch?: number
  bearing?: number
}
export const nagercoil: MapView = { center: [77.42, 8.178], zoom: 10.6 }

interface Props<P extends MapPin> {
  pins?: P[]
  layers?: MapLayer[]
  selectedId?: string
  view?: MapView
  /** Zoom to these points when the map opens and when they change. */
  fitTo?: LngLat[]
  onPinClick?: (asset: P) => void
  onLayerClick?: (layerId: string, properties: Record<string, unknown>) => void
  onMapClick?: (position: LngLat) => void
  /** For custom layers such as 3D models. Return a cleanup function. */
  onReady?: (map: MapLibreMap) => (() => void) | void
  /** Smooth edges, for 3D models. It costs some speed, so flat maps leave it off. */
  smooth?: boolean
  className?: string
  children?: ReactNode
}

/** The one map used by every feature. Pass stable (memoised) arrays for layers and fitTo. */
export function MapContainer<P extends MapPin>({ pins, layers, selectedId, view = nagercoil, fitTo, onPinClick, onLayerClick, onMapClick, onReady, smooth = false, className, children }: Props<P>) {
  const holder = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<MapLibreMap | null>(null)
  const [failed, setFailed] = useState(false)
  const ready = useEffectEvent((m: MapLibreMap) => onReady?.(m))
  const mapClicked = useEffectEvent((position: LngLat) => onMapClick?.(position))
  const layerClicked = useEffectEvent((id: string, properties: Record<string, unknown>) => onLayerClick?.(id, properties))
  const startView = useEffectEvent(() => ({ ...view, canvasContextAttributes: { antialias: smooth } }))

  useEffect(() => {
    let created: MapLibreMap
    let cleanup: (() => void) | void
    try {
      created = new MapLibreMap({ container: holder.current!, style: osmStyle, ...startView(), maxPitch: 75, attributionControl: { compact: false } })
    } catch {
      // No WebGL on this device: the screen's list still works.
      queueMicrotask(() => setFailed(true))
      return
    }
    created.addControl(new NavigationControl({ visualizePitch: true }), 'top-right')
    created.addControl(new GeolocateControl({ positionOptions: { enableHighAccuracy: true } }), 'top-right')
    created.on('click', (e) => mapClicked([e.lngLat.lng, e.lngLat.lat]))
    created.once('style.load', () => {
      cleanup = ready(created)
      setMap(created)
    })
    return () => {
      cleanup?.()
      setMap(null)
      created.remove()
    }
  }, [])

  useEffect(() => {
    if (!map || !layers) return
    const undo = layers.map((layer) => {
      const source = `feature-${layer.id}`
      map.addSource(source, { type: 'geojson', data: layer.data })
      const ids = layer.styles.map((style, i) => {
        const id = `${source}-${i}`
        map.addLayer({ ...style, id, source } as Parameters<MapLibreMap['addLayer']>[0])
        return id
      })
      const click = map.on('click', ids, (e) => layerClicked(layer.id, e.features?.[0]?.properties ?? {}))
      const enter = map.on('mouseenter', ids, () => { map.getCanvas().style.cursor = 'pointer' })
      const leave = map.on('mouseleave', ids, () => { map.getCanvas().style.cursor = '' })
      return () => {
        click.unsubscribe()
        enter.unsubscribe()
        leave.unsubscribe()
        // The style is already gone when the whole map is being removed.
        if (!map.style) return
        ids.forEach((id) => map.removeLayer(id))
        map.removeSource(source)
      }
    })
    return () => undo.forEach((f) => f())
  }, [map, layers])

  useEffect(() => {
    if (!map || !fitTo?.length) return
    const lngs = fitTo.map((p) => p[0])
    const lats = fitTo.map((p) => p[1])
    map.fitBounds([[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]], { padding: 50, maxZoom: 15.5, duration: 0 })
  }, [map, fitTo])

  return (
    <div className={cx('relative isolate overflow-hidden', className)}>
      <div ref={holder} className="h-full w-full" />
      {failed && <p className="absolute inset-0 grid place-items-center p-6 text-center text-muted">This device cannot show the map. Use the list instead.</p>}
      {map && pins?.map((asset) => <Pin key={asset.id} map={map} asset={asset} selected={asset.id === selectedId} onClick={onPinClick} />)}
      {children}
    </div>
  )
}

function Pin<P extends MapPin>({ map, asset, selected, onClick }: { map: MapLibreMap; asset: P; selected: boolean; onClick?: (asset: P) => void }) {
  const [element] = useState(() => document.createElement('div'))
  const marker = useRef<Marker | null>(null)
  const { lng, lat } = asset

  useEffect(() => {
    const added = new Marker({ element }).setLngLat([lng, lat]).addTo(map)
    marker.current = added
    // The button inside is the control, so the wrapper must not be a second one.
    for (const name of ['role', 'aria-label', 'tabindex']) element.removeAttribute(name)
    return () => {
      added.remove()
    }
  }, [map, element, lng, lat])

  useEffect(() => {
    // Where pins overlap, the worst condition stays on top.
    if (marker.current) marker.current.getElement().style.zIndex = String(selected ? 9 : asset.condition ? conditions.indexOf(asset.condition) + 1 : 0)
  }, [selected, asset.condition])

  const Icon = assetTypeIcon[asset.type]
  return createPortal(
    <button
      type="button"
      aria-label={`${asset.name}, ${assetTypeLabel[asset.type]}, ${asset.condition ? conditionLabel[asset.condition] : 'Not inspected'}`}
      aria-pressed={selected}
      title={asset.name}
      onClick={(e) => {
        e.stopPropagation()
        onClick?.(asset)
      }}
      className={cx('grid place-items-center rounded-full border-2 border-white shadow-md transition-transform hover:scale-110', selected ? 'size-10 ring-3 ring-ink' : 'size-8')}
      style={{ background: asset.condition ? conditionColor[asset.condition] : notInspectedColor, color: asset.condition === 'fair' ? '#14262a' : '#fff' }}
    >
      <Icon size={16} strokeWidth={2.5} aria-hidden />
    </button>,
    element,
  )
}
