import type { ExpressionSpecification } from 'maplibre-gl'
import { conditionColor } from '@/shared/labels'
import type { MapLayer } from '@/shared/types'
import { getRoads, type SegmentedRoad } from '../api'

const color = ['match', ['get', 'condition'], 'good', conditionColor.good, 'fair', conditionColor.fair, 'poor', conditionColor.poor, conditionColor.critical] as ExpressionSpecification

export function toSegmentLayer(roads: SegmentedRoad[], selectedId = ''): MapLayer {
  return {
    id: 'road-segments',
    data: {
      type: 'FeatureCollection',
      features: roads.flatMap((r) => r.segments).map(({ id, condition, line }) => ({
        type: 'Feature',
        properties: { id, condition },
        geometry: { type: 'LineString', coordinates: line },
      })),
    },
    styles: [
      { type: 'line', layout: { 'line-cap': 'round' }, paint: { 'line-color': ['case', ['==', ['get', 'id'], selectedId], '#14262a', '#ffffff'], 'line-width': ['case', ['==', ['get', 'id'], selectedId], 17, 11] } },
      { type: 'line', paint: { 'line-color': color, 'line-width': 7 } },
    ],
  }
}

export const loadSegmentLayer = async () => toSegmentLayer(await getRoads())
