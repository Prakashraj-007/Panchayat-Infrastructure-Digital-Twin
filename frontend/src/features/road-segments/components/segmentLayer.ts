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
  return {
    id: 'road-segments',
    data: {
      type: 'FeatureCollection',
      features: [...segmentFeatures, ...unsplitFeatures],
    },
    styles: [
      { type: 'line', layout: { 'line-cap': 'round' }, paint: { 'line-color': ['case', ['==', ['get', 'id'], selectedId], '#10202e', '#ffffff'], 'line-width': ['case', ['==', ['get', 'id'], selectedId], 17, 11] } },
      { type: 'line', paint: { 'line-color': color, 'line-width': 7 } },
    ],
  }
}

export const loadSegmentLayer = async () => toSegmentLayer(await getRoads())
