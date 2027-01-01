import type { LngLat } from '@/shared/types'
import type { RoadPath } from './api'

const metres = (a: LngLat, b: LngLat) =>
  Math.hypot((b[0] - a[0]) * Math.cos((a[1] * Math.PI) / 180), b[1] - a[1]) * 111_195

/** Straight lines between the marked points, for a road that is not on the map. It can be separated at each point. */
export function straightPath(points: LngLat[]): RoadPath {
  let walked = 0
  const at = points.map((p, i) => (walked += i ? metres(points[i - 1], p) : 0))
  return {
    line: points,
    lengthM: Math.round(walked),
    junctions: points.slice(1, -1).map((_, i) => ({ index: i + 1, atM: Math.round(at[i + 1]), ways: 2 })),
  }
}
