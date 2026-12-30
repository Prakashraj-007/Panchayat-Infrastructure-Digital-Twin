import { CatmullRomCurve3, CylinderGeometry, Mesh, MeshStandardMaterial, SphereGeometry, TorusGeometry, TubeGeometry, Vector3, type Group } from 'three'
import type { AssetModel } from '../api'
import { box, patch, tube, turned, type Parts } from './geometry'
import type { Materials } from './materials'
import type { Nature } from './nature'
import { tankSize, written } from './sizes'
import { lettering } from './textures'

const BLUE = '#2f74ad'
const RAIL = '#3f7fb0'

/** Reinforced concrete overhead tank on a ring of columns, the usual kind in the district's villages. */
export function buildTank(model: AssetModel, p: Parts, m: Materials, random: () => number) {
  const { height, litres } = tankSize(model)
  // Water depth is about half the width, so the volume gives both.
  const width = Math.cbrt(litres / 1000 / (0.52 * Math.PI / 4))
  const R = width / 2 + 0.15
  const wall = width * 0.52 + 0.35
  const dome = R * 0.24
  const base = Math.max(2.2, height - wall - dome - 0.35) // underside of the container
  const columns = litres < 45_000 ? 4 : litres < 160_000 ? 6 : 8
  const Rc = R * 0.8
  const thick = 0.2 + R * 0.025
  const spot = (i: number, r: number, y: number) => new Vector3(Math.cos((i / columns) * 2 * Math.PI) * r, y, Math.sin((i / columns) * 2 * Math.PI) * r)
  const dirt = (y: number) => 0.62 + Math.min(0.38, y * 0.22)

  // Ground: grass, then a concrete floor with a raised edge.
  const yard = R + 3.6
  p.add(m.grass(), patch(yard + 5, yard + 5, 0.02, random, '#ffffff', 0.62))
  p.add(m.concrete(), tube(R + 1.5, R + 1.6, 0.16, 48), { y: 0.08, tint: '#d9d5c9' })

  // Columns with footings, tied by beams every three metres.
  const levels = Math.max(1, Math.round(base / 3.1))
  for (let i = 0; i < columns; i++) {
    const foot = spot(i, Rc, 0)
    p.add(m.concrete(), box(0.95, 0.5, 0.95), { x: foot.x, y: 0.3, z: foot.z, ry: (-i / columns) * 2 * Math.PI, shade: dirt })
    p.add(m.concrete(), tube(thick, thick * 1.06, base, 16), { x: foot.x, y: base / 2, z: foot.z, shade: dirt })
    for (let l = 1; l < levels; l++) {
      const y = (base / levels) * l
      const [a, b] = [spot(i, Rc, y), spot(i + 1, Rc, y)]
      const middle = a.clone().add(b).multiplyScalar(0.5)
      p.add(m.concrete(), box(a.distanceTo(b), 0.38, 0.26), { x: middle.x, y, z: middle.z, ry: -Math.atan2(b.z - a.z, b.x - a.x) })
      p.add(m.concrete(), tube(thick * 1.25, thick * 1.25, 0.46, 16), { x: a.x, y, z: a.z })
    }
  }

  // Ring beam and sloping underside.
  p.add(m.concrete(), turned([[Rc - 0.28, base - 0.45], [Rc + 0.28, base - 0.45]]), { shade: () => 0.62 })
  p.add(m.concrete(), turned([[Rc + 0.28, base - 0.45], [Rc + 0.28, base]]), { shade: () => 0.85 })
  p.add(m.concrete(), turned([[0.01, base - 0.12], [Rc - 0.28, base - 0.12]]), { shade: () => 0.5 })
  p.add(m.concrete(), turned([[Rc + 0.28, base], [R, base + 0.45]]), { shade: () => 0.72 })

  // Container: white with blue bands.
  const top = base + 0.45 + wall
  const low = base + 0.45
  const band = Math.min(0.5, wall * 0.14)
  const skin = (y0: number, y1: number, tint: string, r = R) =>
    p.add(m.plaster(), turned([[r, y0], [r, (y0 + y1) / 2], [r, y1]], 64), { tint, shade: (y) => 0.8 + 0.2 * Math.min(1, (y - low) / (wall * 0.5)) })
  skin(low, low + band, BLUE)
  skin(low + band, top - band, '#f3f1ea')
  skin(top - band, top, BLUE)
  // Edge of the roof, then the dome.
  p.add(m.plaster(), turned([[R, top], [R + 0.22, top], [R + 0.22, top + 0.16], [R + 0.05, top + 0.2]], 64), { tint: '#e9e6dc' })
  p.add(m.plaster(), turned(Array.from({ length: 13 }, (_, i) => {
    const a = (i / 12) * (Math.PI / 2)
    return [(R + 0.05) * Math.cos(a) + 0.001, top + 0.2 + Math.sin(a) * dome] as [number, number]
  }), 64), { tint: '#e4e4de' })

  // Air vent and lightning rod on top.
  const peak = top + 0.2 + dome
  p.add(m.metal(), tube(0.16, 0.16, 0.5, 12), { y: peak + 0.2, tint: RAIL })
  p.add(m.metal(), new SphereGeometry(0.34, 16, 8, 0, 2 * Math.PI, 0, Math.PI / 2), { y: peak + 0.42, tint: RAIL })
  p.add(m.metal(), tube(0.012, 0.025, 1.7, 6), { x: 0.5, y: peak + 0.7, tint: '#8d9294' })

  // Walkway around the container, on brackets, with a railing.
  const walk = low + 0.02
  const edge = R + 0.95
  p.add(m.concrete(), turned([[R - 0.05, walk - 0.14], [edge, walk - 0.14]]), { shade: () => 0.62 })
  p.add(m.concrete(), turned([[edge, walk - 0.14], [edge, walk], [R - 0.05, walk]], 64))
  const posts = Math.round(edge * 5)
  const GAP = 3 // posts left out where the stairs arrive
  const around = (r: number, from: number, y: number, radius: number) => {
    const g = new TorusGeometry(r, radius, 6, 72, 2 * Math.PI * (1 - GAP / posts))
    p.add(m.metal(), g.rotateX(Math.PI / 2), { y, ry: -from, tint: RAIL })
  }
  for (let i = 0; i <= posts - GAP; i++) {
    const a = ((i + GAP) / posts) * 2 * Math.PI
    p.add(m.metal(), tube(0.022, 0.022, 1.05, 6), { x: Math.cos(a) * (edge - 0.07), y: walk + 0.52, z: Math.sin(a) * (edge - 0.07), tint: RAIL })
  }
  for (const y of [0.4, 0.75, 1.05]) around(edge - 0.07, (GAP / posts) * 2 * Math.PI, walk + y, y > 1 ? 0.03 : 0.018)

  // Stairs that wind up around the columns to the gap in the railing.
  const rise = 0.24
  const steps = Math.floor(walk / rise)
  const [inner, outer] = [edge + 0.06, edge + 0.86]
  const middle = (inner + outer) / 2
  const perStep = 0.29 / middle
  const end = ((GAP - 1) / posts) * 2 * Math.PI
  const angle = (i: number) => end - (steps - i) * perStep
  for (let i = 1; i <= steps; i++) {
    const a = angle(i)
    p.add(m.metal(), box(outer - inner, 0.045, 0.3), { x: Math.cos(a) * middle, y: i * rise, z: Math.sin(a) * middle, ry: -a, tint: '#7f8a8c' })
    if (i % 3 === 0 || i === steps) p.add(m.metal(), tube(0.02, 0.02, 1, 6), { x: Math.cos(a) * outer, y: i * rise + 0.5, z: Math.sin(a) * outer, tint: RAIL })
  }
  const helix = (r: number, lift: number, radius: number, tint: string) => {
    const line = new CatmullRomCurve3(Array.from({ length: Math.ceil(steps / 2) + 1 }, (_, k) => {
      const i = Math.min(steps, k * 2)
      return new Vector3(Math.cos(angle(i)) * r, i * rise + lift, Math.sin(angle(i)) * r)
    }))
    p.add(m.metal(), new TubeGeometry(line, steps * 2, radius, 6), { tint })
  }
  helix(inner, -0.08, 0.055, RAIL)
  helix(outer, -0.08, 0.055, RAIL)
  helix(outer, 1, 0.028, RAIL)
  helix(outer, 0.55, 0.018, RAIL)
  p.add(m.metal(), box(outer - inner + 0.2, 0.05, 0.9), { x: Math.cos(end + 0.06) * middle, y: walk - 0.02, z: Math.sin(end + 0.06) * middle, ry: -end - 0.06, tint: '#7f8a8c' })
  for (let i = 6; i < steps - 3; i += 7) {
    const a = angle(i)
    const nearest = Math.round((a / (2 * Math.PI)) * columns)
    const column = spot(nearest, Rc, i * rise - 0.35)
    p.bar(m.metal(), column, new Vector3(Math.cos(a) * inner, i * rise - 0.1, Math.sin(a) * inner), 0.035, { tint: '#6f7a7c' })
  }

  // Ladder from the walkway to the roof.
  const side = Math.PI * 0.9
  for (const s of [-0.2, 0.2]) {
    const at = (r: number, y: number) => new Vector3(Math.cos(side) * r - Math.sin(side) * s, y, Math.sin(side) * r + Math.cos(side) * s)
    p.bar(m.metal(), at(R + 0.3, walk), at(R + 0.3, top + 0.95), 0.025, { tint: RAIL })
    p.bar(m.metal(), at(R + 0.3, top + 0.95), at(R - 0.5, top + 0.6), 0.025, { tint: RAIL })
    if (s > 0) for (let y = walk + 0.3; y < top + 0.3; y += 0.3) p.bar(m.metal(), at(R + 0.3, y), at(R + 0.3, y).add(new Vector3(Math.sin(side) * 0.4, 0, -Math.cos(side) * 0.4)), 0.016, { tint: RAIL })
  }

  // Pipes: water in, water out and overflow, down to a valve chamber.
  const pipe = (x: number, z: number, radius: number, tint: string, out: number) => {
    const line = new CatmullRomCurve3([new Vector3(x, base, z), new Vector3(x, 1.05, z), new Vector3(x, 0.62, z + 0.12), new Vector3(x, 0.5, z + 0.5), new Vector3(x, 0.5, z + out)], false, 'catmullrom', 0.1)
    p.add(m.metal(), new TubeGeometry(line, 40, radius, 12), { tint })
    for (let y = 2.4; y < base - 0.4; y += 2.6) p.add(m.metal(), tube(radius * 1.6, radius * 1.6, 0.09, 12), { x, y, z, tint: '#565f62' })
  }
  pipe(-0.45, 0, 0.12, '#2c6aa0', R + 1.9)
  pipe(0.05, 0, 0.15, '#47555c', R + 1.9)
  pipe(0.5, 0, 0.07, '#9aa3a5', R + 0.6)
  const chamber = R + 2.3
  p.add(m.concrete(), box(1.9, 0.75, 1.3), { x: -0.2, y: 0.37, z: chamber, shade: dirt })
  p.add(m.concrete(), box(2.1, 0.1, 1.5), { x: -0.2, y: 0.8, z: chamber, tint: '#e2dfd5' })
  for (const x of [-0.55, 0.15]) {
    p.add(m.metal(), tube(0.03, 0.03, 0.4, 8), { x, y: 1.03, z: chamber, tint: '#4c5557' })
    p.add(m.metal(), new TorusGeometry(0.17, 0.025, 8, 20), { x, y: 1.22, z: chamber, rx: Math.PI / 2, tint: '#b53527' })
    p.add(m.metal(), box(0.32, 0.02, 0.03), { x, y: 1.22, z: chamber, tint: '#b53527' })
  }

  // Name painted on two sides.
  const capacity = written(model.specs, 'capacity')
  const words = lettering([model.panchayat.toUpperCase(), capacity ? capacity.toUpperCase() : 'DRINKING WATER'], 1024, 256, '#1d4f80', null)
  const ink = new MeshStandardMaterial({ map: words, transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
  const tall = Math.min(wall - band * 2 - 0.2, 1.5)
  const arc = Math.min(2.4, (tall * 4) / R)
  const text = (turn: number) => {
    const label = new Mesh(new CylinderGeometry(R + 0.012, R + 0.012, tall, 32, 1, true, -arc / 2 + turn, arc), ink)
    label.position.y = (low + top) / 2 + 0.1
    label.receiveShadow = true
    label.renderOrder = 5
    return label
  }
  return {
    radius: R + 2.6, height: peak,
    finish(group: Group, nature: Nature) {
      group.add(text(0.15), text(Math.PI + 0.15))
      group.userData.own = [ink, words]
      nature.palms(group, [[yard + 2.4, -yard + 0.5], [-yard - 1.6, -yard + 2.4], [-yard + 0.6, -yard - 2.6]], random)
      nature.grass(group, 70, [yard + 3, yard + 3], 0.72, random)
    },
  }
}
