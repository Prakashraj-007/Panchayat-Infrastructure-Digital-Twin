import type { ExpressionSpecification } from 'maplibre-gl'
import { conditionColor } from '@/shared/labels'
import type { MapLayer } from '@/shared/types'
import { getRoads, type SegmentedRoad } from '../api'

const color = [
  'match',
  ['get', 'condition'],
  'good', conditionColor.good,
  'fair', conditionColor.fair,
  'poor', conditionColor.poor,
  'critical', conditionColor.critical,
  '#9aa5a8',
] as ExpressionSpecification

export function toSegmentLayer(roads: SegmentedRoad[], selectedId = ''): MapLayer {
  const segmentFeatures = roads.flatMap((r) => r.segments).map(({ id, condition, line }) => ({
    type: 'Feature' as const,
    properties: { id, condition: condition ?? 'uninspected' },
    geometry: { type: 'LineString' as const, coordinates: line },
  }))
  const unsplitFeatures = roads
    .filter((r) => r.segments.length === 0 && r.line.length >= 2)
    .map((r) => ({
      type: 'Feature' as const,
      properties: { id: r.assetId, condition: 'uninspected' },
      geometry: { type: 'LineString' as const, coordinates: r.line },
    }))
  // A dot where one segment ends and the next begins.
  const borders = roads.flatMap((r) => r.segments.slice(1)).filter((s) => s.line.length > 0).map(({ id, line }) => ({
    type: 'Feature' as const,
    properties: { id },
    geometry: { type: 'Point' as const, coordinates: line[0] },
  }))
  return {
    id: 'road-segments',
    data: {
      type: 'FeatureCollection',
      features: [...segmentFeatures, ...unsplitFeatures, ...borders],
    },
    styles: [
      { type: 'line', filter: ['==', ['geometry-type'], 'LineString'], layout: { 'line-cap': 'round' }, paint: { 'line-color': ['case', ['==', ['get', 'id'], selectedId], '#10202e', '#ffffff'], 'line-width': ['case', ['==', ['get', 'id'], selectedId], 17, 11] } },
      { type: 'line', filter: ['==', ['geometry-type'], 'LineString'], paint: { 'line-color': color, 'line-width': 7 } },
      { type: 'circle', filter: ['==', ['geometry-type'], 'Point'], minzoom: 13, paint: { 'circle-radius': 4, 'circle-color': '#fff', 'circle-stroke-color': '#10202e', 'circle-stroke-width': 2 } },
    ],
  }
}

/** On the asset map, a road without segments is already drawn in its own colour. */
export const loadSegmentLayer = async () => toSegmentLayer((await getRoads()).filter((r) => r.segments.length > 0))
