import { CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, ShapeGeometry, Shape, type BufferGeometry, type Material, type Texture } from 'three'
import type { LngLat } from '@/shared/types'
import type { AssetModel } from '../api'
import { buildBuilding } from './building'
import { Parts, randomFor, roundCorners, sweep, toMetres, type P2 } from './geometry'
import { buildDrain, buildRoad } from './lines'
import type { Materials } from './materials'
import type { Nature } from './nature'
import { buildPond, standardPond } from './pond'
import { buildStreetlight } from './streetlight'
import { buildTank } from './tank'

/** Not drawn; it only tells which model was tapped. It is a little larger than the model, so thin things are easy to tap. */
const touch = new MeshBasicMaterial({ side: DoubleSide })

/** The corners of a road, drain or pond, in metres from the asset's position. Empty for a single point. */
export function outlineOf(model: AssetModel, origin: LngLat = [model.lng, model.lat]): P2[] {
  const { geometry } = model
  const points = geometry.type === 'LineString' ? geometry.coordinates
    : geometry.type === 'Polygon' ? geometry.coordinates[0]
    : geometry.type === 'MultiLineString' ? [...geometry.coordinates].sort((a, b) => b.length - a.length)[0]
    : geometry.type === 'MultiPolygon' ? geometry.coordinates[0][0] : []
  return points.map(([lng, lat]) => toMetres(origin, [lng, lat]))
}

/** The direction to look in, in degrees from north: along a road or drain, or towards the front of the rest. */
export function bestView(model: AssetModel): number {
  const line = model.type === 'road' || model.type === 'drain' ? outlineOf(model) : []
  if (line.length < 2) return model.rotation - 26
  const nearest = line.reduce((best, p, i) => (Math.hypot(...p) < Math.hypot(...line[best]) ? i : best), 0)
  const [a, b] = nearest ? [line[nearest - 1], line[nearest]] : [line[0], line[1]]
  return (Math.atan2(b[0] - a[0], a[1] - b[1]) * 180) / Math.PI - 24
}

const turned = ([x, z]: P2, degrees: number): P2 => {
  const a = (degrees * Math.PI) / 180
  return [x * Math.cos(a) - z * Math.sin(a), x * Math.sin(a) + z * Math.cos(a)]
}

export function buildModel(model: AssetModel, m: Materials, nature: Nature): Group {
  const random = randomFor(model.assetId)
  const parts = new Parts()
  const drawn = outlineOf(model)
  const flat = { alpha: [0, 0.95, 0.95, 0] }
  let area: BufferGeometry
  let finish: (group: Group, nature: Nature) => void
  let turn = 0

  if (model.type === 'road' || model.type === 'drain') {
    // Without a drawn line, a short straight piece marks the place.
    const line = drawn.length > 1 ? drawn : ([[0, 20], [0, -20]] as P2[]).map((q) => turned(q, model.rotation))
    const path = roundCorners(line, model.type === 'road' ? 7 : 1.5)
    const made = (model.type === 'road' ? buildRoad : buildDrain)(model, path, parts, m, random)
    for (const s of [-1, 1]) parts.add(m.ring(model.condition), sweep(path, [-0.2, -0.13, 0.13, 0.2].map((d) => [s * made.edge + d, 0.05]), flat))
    area = sweep(path, [[-made.reach, 0.2], [made.reach, 0.2]])
    finish = made.finish
  } else if (model.type === 'pond') {
    const outline = drawn.length > 3 ? roundCorners(drawn, 4, true) : standardPond(model, random)
    const made = buildPond(model, outline, parts, m, random)
    parts.add(m.ring(model.condition), sweep(made.outline, [-0.35, -0.24, 0.24, 0.35].map((d) => [made.edge + d, 0.05]), { ...flat, closed: true }))
    const shape = new Shape()
    made.outline.forEach(([x, z], i) => (i ? shape.lineTo(x, -z) : shape.moveTo(x, -z)))
    area = new ShapeGeometry(shape).rotateX(-Math.PI / 2).translate(0, 0.9, 0)
    finish = made.finish
  } else {
    const made = { tank: buildTank, building: buildBuilding, streetlight: buildStreetlight }[model.type](model, parts, m, random)
    const circle = Array.from({ length: 72 }, (_, i): P2 => [Math.cos((i / 72) * 2 * Math.PI) * made.radius, Math.sin((i / 72) * 2 * Math.PI) * made.radius])
    const thin = Math.min(0.32, 0.12 + made.radius * 0.025)
    parts.add(m.ring(model.condition), sweep(circle, [-thin, -thin * 0.7, thin * 0.7, thin].map((d) => [d, 0.05]), { ...flat, closed: true }))
    area = new CylinderGeometry(made.radius * 0.9, made.radius, made.height, 16).translate(0, made.height / 2, 0)
    finish = made.finish
    turn = (-model.rotation * Math.PI) / 180
  }

  const group = parts.build()
  finish(group, nature)
  const tap = new Mesh(area, touch)
  tap.visible = false
  tap.userData.assetId = model.assetId
  group.add(tap)
  group.userData.tap = tap
  group.rotation.y = turn
  return group
}

/** Frees the graphics memory of one model. Shared materials and palms stay. */
export function disposeModel(group: Group) {
  for (const child of group.children as Mesh[]) {
    if (child.userData.shared) (child as Mesh & { dispose(): void }).dispose()
    else child.geometry.dispose()
  }
  for (const own of (group.userData.own ?? []) as (Material | Texture)[]) own.dispose()
}
