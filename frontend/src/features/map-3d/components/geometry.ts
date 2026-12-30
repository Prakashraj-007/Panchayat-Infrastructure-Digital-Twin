import {
  BoxGeometry, BufferGeometry, Color, CylinderGeometry, Euler, Float32BufferAttribute, Group, LatheGeometry, Matrix4, Mesh,
  Quaternion, Vector2, Vector3, type Material,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { LngLat } from '@/shared/types'

/* Everything is in metres. x = east, y = up, z = south. */
export type P2 = readonly [x: number, z: number]

const EARTH = 2 * Math.PI * 6371008.8

/** Web Mercator position in the 0 to 1 range MapLibre uses. */
export function mercator([lng, lat]: LngLat) {
  const rad = (lat * Math.PI) / 180
  return { x: (lng + 180) / 360, y: (1 - Math.log(Math.tan(Math.PI / 4 + rad / 2)) / Math.PI) / 2 }
}
/** Size of one metre in that range. */
export const metreAt = (lat: number) => 1 / (EARTH * Math.cos((lat * Math.PI) / 180))

/** Metres east and south of `origin`. */
export function toMetres(origin: LngLat, point: LngLat): P2 {
  const o = mercator(origin)
  const p = mercator(point)
  const metre = metreAt(origin[1])
  return [(p.x - o.x) / metre, (p.y - o.y) / metre]
}

/** The same number every time for the same text, so an asset always looks the same. */
export function randomFor(text: string) {
  let h = 1779033703 ^ text.length
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 3432918353)
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    h ^= h >>> 16
    return (h >>> 0) / 4294967296
  }
}

interface Place {
  x?: number
  y?: number
  z?: number
  rx?: number
  ry?: number
  rz?: number
  tint?: string
  /** Brightness by height, for dirt near the ground and shade in corners. */
  shade?: (y: number) => number
}

/** Collects the pieces of one model and joins them, so each material is drawn only once. */
export class Parts {
  private lists = new Map<Material, BufferGeometry[]>()

  add(material: Material, geometry: BufferGeometry, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, tint, shade }: Place = {}) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry
    if (g !== geometry) geometry.dispose()
    g.applyMatrix4(new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(rx, ry, rz)), new Vector3(1, 1, 1)))
    if (!g.getAttribute('color')) {
      const c = new Color(tint ?? '#ffffff')
      const position = g.getAttribute('position')
      const colors = new Float32Array(position.count * 3)
      for (let i = 0; i < position.count; i++) {
        const s = shade ? shade(position.getY(i)) : 1
        colors.set([c.r * s, c.g * s, c.b * s], i * 3)
      }
      g.setAttribute('color', new Float32BufferAttribute(colors, 3))
    }
    const list = this.lists.get(material)
    if (list) list.push(g)
    else this.lists.set(material, [g])
    return this
  }

  /** A round bar between two points. */
  bar(material: Material, a: Vector3, b: Vector3, radius: number, place: Pick<Place, 'tint'> = {}, sides = 6) {
    const along = b.clone().sub(a)
    const g = tube(radius, radius, along.length(), sides)
    g.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), along.normalize()))
    const middle = a.clone().add(b).multiplyScalar(0.5)
    return this.add(material, g, { x: middle.x, y: middle.y, z: middle.z, ...place })
  }

  build(): Group {
    const group = new Group()
    for (const [material, list] of this.lists) {
      const mesh = new Mesh(mergeGeometries(list), material)
      list.forEach((g) => g.dispose())
      mesh.castShadow = !material.transparent && material.colorWrite
      mesh.receiveShadow = true
      mesh.renderOrder = material.userData.order ?? 0
      group.add(mesh)
    }
    return group
  }
}

const scaleUv = (g: BufferGeometry, u: number, v: number) => {
  const uv = g.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * u, uv.getY(i) * v)
  return g
}

/** A box whose texture keeps its real size on every face. */
export function box(w: number, h: number, d: number) {
  const g = new BoxGeometry(w, h, d).toNonIndexed()
  const [p, n, uv] = [g.getAttribute('position'), g.getAttribute('normal'), g.getAttribute('uv')]
  for (let i = 0; i < p.count; i++) {
    if (Math.abs(n.getY(i)) > 0.5) uv.setXY(i, p.getX(i), p.getZ(i))
    else uv.setXY(i, Math.abs(n.getX(i)) > 0.5 ? p.getZ(i) : p.getX(i), p.getY(i))
  }
  return g
}

export function tube(top: number, bottom: number, height: number, sides = 12, open = false) {
  const g = scaleUv(new CylinderGeometry(top, bottom, height, sides, 1, open), 2 * Math.PI * Math.max(top, bottom), height)
  const [p, n, uv] = [g.getAttribute('position'), g.getAttribute('normal'), g.getAttribute('uv')]
  for (let i = 0; i < p.count; i++) if (Math.abs(n.getY(i)) > 0.99) uv.setXY(i, p.getX(i), p.getZ(i))
  return g
}

/** Turns an outline [radius, height] around the centre. Go from the bottom up for a surface seen from outside. */
export function turned(outline: [number, number][], sides = 48) {
  const length = outline.slice(1).reduce((sum, [r, y], i) => sum + Math.hypot(r - outline[i][0], y - outline[i][1]), 0)
  return scaleUv(new LatheGeometry(outline.map(([r, y]) => new Vector2(r, y)), sides), 2 * Math.PI * Math.max(...outline.map((o) => o[0])), length)
}

const lengthOf = (a: P2, b: P2) => Math.hypot(b[0] - a[0], b[1] - a[1])
export const pathLength = (path: P2[]) => path.slice(1).reduce((sum, p, i) => sum + lengthOf(path[i], p), 0)

/** Rounds the corners, because a drawn line has only a few points. */
export function roundCorners(path: P2[], radius: number, closed = false): P2[] {
  const points = path.filter((p, i) => i === 0 || lengthOf(p, path[i - 1]) > 0.05)
  if (closed && points.length > 1 && lengthOf(points[0], points[points.length - 1]) < 0.05) points.pop()
  if (points.length < 3) return points
  const out: P2[] = []
  points.forEach((p, i) => {
    if (!closed && (i === 0 || i === points.length - 1)) return out.push(p)
    const before = points[(i + points.length - 1) % points.length]
    const after = points[(i + 1) % points.length]
    const toward = (q: P2): P2 => {
      const t = Math.min(radius, lengthOf(p, q) * 0.45) / lengthOf(p, q)
      return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]
    }
    const [a, b] = [toward(before), toward(after)]
    for (let k = 0; k <= 5; k++) {
      const t = k / 5
      const mix = (n: 0 | 1) => (1 - t) ** 2 * a[n] + 2 * t * (1 - t) * p[n] + t * t * b[n]
      out.push([mix(0), mix(1)])
    }
  })
  return out
}

/** The sideways direction (to the right when walking along the path) at each point, longer at corners. */
function sides(path: P2[], closed: boolean): P2[] {
  const n = path.length
  const right = (i: number): P2 => {
    const [a, b] = [path[(i + n) % n], path[(i + 1 + n) % n]]
    const l = lengthOf(a, b) || 1
    return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]
  }
  return path.map((_, i) => {
    const before = right(closed || i > 0 ? i - 1 : i)
    const after = right(closed || i < n - 1 ? i : i - 1)
    const sum: P2 = [before[0] + after[0], before[1] + after[1]]
    const size = Math.hypot(...sum) || 1
    const unit: P2 = [sum[0] / size, sum[1] / size]
    const stretch = Math.min(2, 1 / Math.max(0.2, unit[0] * after[0] + unit[1] * after[1]))
    return [unit[0] * stretch, unit[1] * stretch]
  })
}

export function offsetPath(path: P2[], distance: number, closed = false): P2[] {
  const s = sides(path, closed)
  return path.map((p, i) => [p[0] + s[i][0] * distance, p[1] + s[i][1] * distance])
}

interface Sweep {
  closed?: boolean
  tint?: string
  /** See-through value for each profile point, for ground that fades into the map. */
  alpha?: number[]
}

/**
 * Pulls a cross-section along a path. Profile points are [metres to the right, height], left to right;
 * the visible side is up. This makes roads, drains and pond banks.
 */
export function sweep(path: P2[], profile: [number, number][], { closed = false, tint = '#ffffff', alpha }: Sweep = {}) {
  const s = sides(path, closed)
  const across = profile.map((_, j) => pathLength(profile.slice(0, j + 1)))
  const count = closed ? path.length : path.length - 1
  const position: number[] = []
  const uv: number[] = []
  const color: number[] = []
  const c = new Color(tint)
  let walked = 0
  for (let i = 0; i < count; i++) {
    const next = (i + 1) % path.length
    const step = lengthOf(path[i], path[next])
    const corner = (k: number, j: number, along: number) => {
      position.push(path[k][0] + s[k][0] * profile[j][0], profile[j][1], path[k][1] + s[k][1] * profile[j][0])
      uv.push(across[j], along)
      color.push(c.r, c.g, c.b)
      if (alpha) color.push(alpha[j])
    }
    for (let j = 0; j < profile.length - 1; j++) {
      corner(i, j, walked); corner(i, j + 1, walked); corner(next, j + 1, walked + step)
      corner(i, j, walked); corner(next, j + 1, walked + step); corner(next, j, walked + step)
    }
    walked += step
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(position, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  g.setAttribute('color', new Float32BufferAttribute(color, alpha ? 4 : 3))
  g.computeVertexNormals()
  return g
}

/** The piece of a path between two distances from its start. */
export function pieceOf(path: P2[], from: number, to: number): P2[] {
  const out: P2[] = []
  let walked = 0
  for (let i = 1; i < path.length; i++) {
    const step = lengthOf(path[i - 1], path[i])
    const at = (d: number): P2 => {
      const t = (d - walked) / step
      return [path[i - 1][0] + (path[i][0] - path[i - 1][0]) * t, path[i - 1][1] + (path[i][1] - path[i - 1][1]) * t]
    }
    if (walked + step > from && walked < to) {
      if (!out.length) out.push(at(Math.max(from, walked)))
      out.push(at(Math.min(to, walked + step)))
    }
    walked += step
  }
  return out
}

/** Where a distance along the path is, and the direction there (radians, for rotation.y). */
export function pointAlong(path: P2[], distance: number): { x: number; z: number; ry: number } {
  const [a, b] = pieceOf(path, Math.max(0, distance - 0.05), distance + 0.05)
  return { x: b[0], z: b[1], ry: Math.atan2(b[0] - a[0], b[1] - a[1]) }
}

/** Longer at both ends by `extra` metres. */
export function extended(path: P2[], extra: number): P2[] {
  const grow = (end: P2, inside: P2): P2 => {
    const t = extra / (lengthOf(end, inside) || 1)
    return [end[0] + (end[0] - inside[0]) * t, end[1] + (end[1] - inside[1]) * t]
  }
  return [grow(path[0], path[1]), ...path.slice(1, -1), grow(path[path.length - 1], path[path.length - 2])]
}

/** A patch of ground that fades out at its uneven edge. */
export function patch(rx: number, rz: number, y: number, random: () => number, tint = '#ffffff', solid = 0.6) {
  const around = 60
  const [a1, a2] = [random() * 6, random() * 6]
  const wobble = Array.from({ length: around }, (_, i) => 1 + 0.09 * Math.sin((i / around) * 4 * Math.PI + a1) + 0.06 * Math.sin((i / around) * 10 * Math.PI + a2))
  const ring = (i: number, r: number): P2 => {
    const a = ((i % around) / around) * 2 * Math.PI
    const k = r * (r > solid ? wobble[i % around] : 1)
    return [Math.cos(a) * rx * k, Math.sin(a) * rz * k]
  }
  const position: number[] = []
  const uv: number[] = []
  const color: number[] = []
  const c = new Color(tint)
  const push = ([x, z]: P2, a: number) => {
    position.push(x, y, z)
    uv.push(x, z)
    color.push(c.r, c.g, c.b, a)
  }
  for (let i = 0; i < around; i++) {
    push([0, 0], 1); push(ring(i + 1, solid), 1); push(ring(i, solid), 1)
    push(ring(i, solid), 1); push(ring(i + 1, solid), 1); push(ring(i + 1, 1), 0)
    push(ring(i, solid), 1); push(ring(i + 1, 1), 0); push(ring(i, 1), 0)
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(position, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  g.setAttribute('color', new Float32BufferAttribute(color, 4))
  g.computeVertexNormals()
  return g
}
