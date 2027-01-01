import type { LngLat } from '@/shared/types'
import type { RoadPart } from './api'

/** Metres from a point to a line. Flat geometry is exact enough over a few kilometres. */
export function distanceToLine([lng, lat]: LngLat, line: LngLat[]): number {
  const perDegree = 111_195
  const shrink = Math.cos((lat * Math.PI) / 180)
  const points = line.map(([x, y]) => [(x - lng) * shrink * perDegree, (y - lat) * perDegree])
  let best = points.length ? Math.hypot(...points[0]) : Infinity
  for (let i = 1; i < points.length; i++) {
    const [[ax, ay], [bx, by]] = [points[i - 1], points[i]]
    const [dx, dy] = [bx - ax, by - ay]
    const size = dx * dx + dy * dy
    const t = size ? Math.min(1, Math.max(0, -(ax * dx + ay * dy) / size)) : 0
    best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy))
  }
  return best
}

/** A photo further than this from a road was not taken on it. */
export const ON_ROAD_M = 50

/** The road part closest to a position, and how far away it is. */
export function nearestPart(here: LngLat, parts: RoadPart[]): { part: RoadPart; metres: number } | null {
  const found = parts.map((part) => ({ part, metres: Math.round(distanceToLine(here, part.line)) }))
  return found.sort((a, b) => a.metres - b.metres)[0] ?? null
}
