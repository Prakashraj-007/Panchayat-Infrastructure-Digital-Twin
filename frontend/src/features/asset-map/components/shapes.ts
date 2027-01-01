import type { Feature, Geometry, Position } from 'geojson'
import { conditionColor, notInspectedColor } from '@/shared/labels'
import type { AssetType, LngLat, MapLayer } from '@/shared/types'
import type { MapAsset } from '../api'

export const SHAPES = 'asset-shapes'

/** Roads and drains as lines, ponds as areas. Every asset also has a pin, so points are left out. */
export function shapeLayer(assets: MapAsset[]): MapLayer {
  return {
    id: SHAPES,
    data: {
      type: 'FeatureCollection',
      features: assets.filter((a) => a.geometry.type !== 'Point').map((a) => ({
        type: 'Feature',
        properties: { id: a.id, color: a.condition ? conditionColor[a.condition] : notInspectedColor },
        geometry: a.geometry,
      })),
    },
    styles: [
      { type: 'fill', filter: ['==', ['geometry-type'], 'Polygon'], paint: { 'fill-color': ['get', 'color'], 'fill-opacity': 0.35 } },
      { type: 'line', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['get', 'color'], 'line-width': 5 } },
    ],
  }
}

/** Every corner of a shape, so the map can zoom to show all of it. */
export function corners(geometry: Geometry): LngLat[] {
  if (geometry.type === 'GeometryCollection') return geometry.geometries.flatMap(corners)
  const flat = (c: unknown): LngLat[] =>
    typeof (c as Position)[0] === 'number' ? [[(c as Position)[0], (c as Position)[1]]] : (c as unknown[]).flatMap(flat)
  return flat(geometry.coordinates)
}

/** The fewest points that make a line, an area or a single position. */
export const pointsNeeded = (type: AssetType) => (type === 'pond' ? 3 : type === 'road' || type === 'drain' ? 2 : 1)

/** What the user has marked so far on the "Add asset" map. */
export function drawingLayer(type: AssetType, points: LngLat[]): MapLayer {
  const feature = (geometry: Geometry): Feature => ({ type: 'Feature', properties: {}, geometry })
  const features = points.map((p) => feature({ type: 'Point', coordinates: p }))
  if (type === 'pond' && points.length > 2) features.push(feature({ type: 'Polygon', coordinates: [[...points, points[0]]] }))
  else if (points.length > 1) features.push(feature({ type: 'LineString', coordinates: points }))
  return {
    id: 'new-asset',
    data: { type: 'FeatureCollection', features },
    styles: [
      { type: 'fill', filter: ['==', ['geometry-type'], 'Polygon'], paint: { 'fill-color': '#0b5a86', 'fill-opacity': 0.3 } },
      { type: 'line', filter: ['!=', ['geometry-type'], 'Point'], paint: { 'line-color': '#0b5a86', 'line-width': 4 } },
      { type: 'circle', filter: ['==', ['geometry-type'], 'Point'], paint: { 'circle-radius': 8, 'circle-color': '#0b5a86', 'circle-stroke-color': '#fff', 'circle-stroke-width': 3 } },
    ],
  }
}
