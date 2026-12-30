import { BufferGeometry, Float32BufferAttribute, Mesh, MeshStandardMaterial, PlaneGeometry, TorusGeometry, type Group } from 'three'
import type { AssetModel } from '../api'
import { box, patch, tube, type Parts } from './geometry'
import type { Materials } from './materials'
import type { Nature } from './nature'
import { buildingSize, written } from './sizes'
import { lettering } from './textures'

const styles = {
  school: { wall: '#f0dca2', trim: '#8c3b32', wood: '#35608a', shape: 3, tiled: true },
  anganwadi: { wall: '#f4c4b4', trim: '#4d8f86', wood: '#2f7f95', shape: 1.5, tiled: true },
  library: { wall: '#d5e2c4', trim: '#5e7a4a', wood: '#6a4630', shape: 1.6, tiled: true },
  hall: { wall: '#efd8bc', trim: '#a4573d', wood: '#6a4630', shape: 1.5, tiled: false },
  office: { wall: '#f4ead0', trim: '#9b3f34', wood: '#6a4630', shape: 1.7, tiled: false },
}
function styleOf(model: AssetModel) {
  const use = `${written(model.specs, 'use')} ${model.name}`.toLowerCase()
  const known = (Object.keys(styles) as (keyof typeof styles)[]).find((k) => use.includes(k))
  return styles[known ?? 'office']
}

/** One face from its corners, counter-clockwise from outside. The texture lies flat on it, in metres. */
function face(corners: [number, number, number][], uvs: [number, number][]) {
  const order = corners.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2]
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(order.flatMap((i) => corners[i]), 3))
  g.setAttribute('uv', new Float32BufferAttribute(order.flatMap((i) => uvs[i]), 2))
  g.computeVertexNormals()
  return g
}

/** Public building with a front veranda. Its front faces south before it is turned. */
export function buildBuilding(model: AssetModel, p: Parts, m: Materials, random: () => number) {
  const { floors, footprint } = buildingSize(model)
  const style = styleOf(model)
  const tiled = style.tiled && floors === 1
  const depth = Math.max(4.5, Math.sqrt(footprint / style.shape))
  const width = Math.max(5, footprint / depth)
  const veranda = Math.min(2.2, depth * 0.28)
  const [plinth, storey] = [0.6, 3.3]
  const front = depth / 2 - veranda // the wall behind the veranda
  const back = -depth / 2
  const eaves = plinth + storey * floors
  const dirt = (y: number) => 0.7 + Math.min(0.3, y * 0.22)
  const wall = { tint: style.wall, shade: dirt }

  p.add(m.grass(), patch(width / 2 + 9, depth / 2 + 9, 0.02, random, '#ffffff', 0.68))
  p.add(m.soil(), patch(width / 2 + 3, 4.5, 0.03, random).translate(0, 0, depth / 2 + 3))
  p.add(m.stone(), box(width + 0.5, plinth, depth + 0.5), { y: plinth / 2, shade: dirt })
  p.add(m.concrete(), box(width + 0.6, 0.08, depth + 0.6), { y: plinth, tint: '#c98f78' })
  p.add(m.plaster(), box(width, storey * floors, depth - veranda), { y: plinth + (storey * floors) / 2, z: (front + back) / 2, ...wall })
  // Painted band along the foot of the walls.
  p.add(m.plaster(), box(width + 0.04, 0.8, depth - veranda + 0.04), { y: plinth + 0.44, z: (front + back) / 2, tint: style.trim, shade: dirt })

  /** `out` is the distance the wall stands from the centre, along the direction it faces. */
  const onWall = (turn: number, out: number, along: number, y: number, lift: number) => ({
    x: Math.sin(turn) * (out + lift) + Math.cos(turn) * along, y, z: Math.cos(turn) * (out + lift) - Math.sin(turn) * along, ry: turn,
  })
  function windowAt(turn: number, out: number, along: number, floor: number, shade = true) {
    const y = plinth + floor * storey + 1.6
    const at = (dx: number, dy: number, lift: number) => onWall(turn, out, along + dx, y + dy, lift)
    p.add(m.plain(), box(1.42, 1.42, 0.1), { ...at(0, 0, 0.02), tint: style.wood })
    p.add(m.glass(), box(1.22, 1.22, 0.02), { ...at(0, 0, 0.072), tint: '#26363c' })
    p.add(m.plain(), box(0.06, 1.22, 0.05), { ...at(0, 0, 0.09), tint: style.wood })
    p.add(m.plain(), box(1.22, 0.05, 0.05), { ...at(0, 0.25, 0.09), tint: style.wood })
    for (let i = -4; i <= 4; i++) if (i) p.add(m.metal(), box(0.016, 1.22, 0.016), { ...at(i * 0.135, 0, 0.11), tint: '#3d464a' })
    p.add(m.concrete(), box(1.6, 0.07, 0.2), { ...at(0, -0.75, 0.1), tint: '#e8e4d8' })
    if (shade) p.add(m.concrete(), box(1.9, 0.09, 0.62), { ...at(0, 0.88, 0.3), tint: '#e8e4d8' })
  }
  function doorAt(along: number, floor: number) {
    const y = plinth + floor * storey
    const at = (dx: number, dy: number, lift: number) => onWall(0, front, along + dx, y + dy, lift)
    p.add(m.plain(), box(1.36, 2.3, 0.12), { ...at(0, 1.15, 0.02), tint: '#efe9da' })
    for (const s of [-0.3, 0.3]) {
      p.add(m.plain(), box(0.57, 2.12, 0.05), { ...at(s, 1.07, 0.09), tint: style.wood })
      for (const dy of [0.55, 1.55]) p.add(m.plain(), box(0.38, 0.7, 0.02), { ...at(s, dy, 0.12), tint: style.wood, shade: () => 0.72 })
      p.add(m.metal(), box(0.03, 0.18, 0.04), { ...at(s * 0.25, 1.05, 0.14), tint: '#c9a24a' })
    }
  }

  // Openings: doors and windows in turn, one for each bay.
  const bays = Math.max(2, Math.round(width / 3))
  const bay = width / bays
  for (let f = 0; f < floors; f++) {
    for (let i = 0; i < bays; i++) {
      const x = -width / 2 + bay * (i + 0.5)
      if (i % 3 === (bays > 2 ? 1 : 0)) doorAt(x, f)
      else windowAt(0, front, x, f, false)
      windowAt(Math.PI, -back, x, f)
    }
    const deep = depth - veranda
    const count = Math.max(1, Math.floor(deep / 3.2))
    for (let i = 0; i < count; i++) {
      const along = -deep / 2 + (deep / count) * (i + 0.5)
      windowAt(Math.PI / 2, width / 2, along - (front + back) / 2, f)
      windowAt(-Math.PI / 2, width / 2, along + (front + back) / 2, f)
    }
  }

  // Veranda columns on each floor, and a railing upstairs.
  const postZ = depth / 2 - 0.2
  for (let f = 0; f < floors; f++) {
    const y = plinth + f * storey
    for (let i = 0; i <= bays; i++) {
      const x = -width / 2 + 0.17 + (i / bays) * (width - 0.34)
      p.add(m.plaster(), box(0.3, storey - 0.3, 0.3), { x, y: y + (storey - 0.3) / 2, z: postZ, tint: '#f7f3e8', shade: dirt })
      p.add(m.plaster(), box(0.42, 0.45, 0.42), { x, y: y + 0.24, z: postZ, tint: style.trim })
      p.add(m.plaster(), box(0.4, 0.14, 0.4), { x, y: y + storey - 0.42, z: postZ, tint: '#f7f3e8' })
    }
    p.add(m.plaster(), box(width, 0.32, 0.3), { y: y + storey - 0.2, z: postZ, tint: '#f7f3e8' })
    // Tube lights under the veranda roof, and their light on the floor.
    for (let i = 0; i < bays; i += 2) {
      const x = -width / 2 + bay * (i + 0.5)
      p.add(m.lamp(), box(1.1, 0.05, 0.06), { x, y: y + storey - 0.5, z: front + 0.06, tint: '#fbfaf2' })
      p.add(m.pool(), new PlaneGeometry(bay * 2.4, veranda * 2.6).rotateX(-Math.PI / 2), { x, y: y + 0.06, z: front + veranda * 0.55 })
      p.add(m.pool(), new PlaneGeometry(bay * 2.2, storey * 1.5), { x, y: y + storey * 0.62, z: front + 0.14 })
    }
    if (f > 0) {
      p.add(m.concrete(), box(width + 0.5, 0.16, veranda + 0.35), { y: y - 0.02, z: front + veranda / 2 + 0.1, tint: '#eeeadf' })
      for (const h of [0.45, 0.95]) p.add(m.metal(), box(width - 0.4, 0.05, 0.05), { y: y + h, z: postZ, tint: '#59656a' })
      for (let x = -width / 2 + 0.4; x < width / 2 - 0.2; x += 0.16) p.add(m.metal(), box(0.02, 0.9, 0.02), { x, y: y + 0.5, z: postZ, tint: '#59656a' })
    }
  }

  // Steps to the veranda.
  const steps = Math.min(3.2, bay)
  const entry = -width / 2 + bay * ((bays > 2 ? 1 : 0) + 0.5)
  for (let i = 0; i < 3; i++) p.add(m.concrete(), box(steps, plinth - i * 0.2, 0.32), { x: entry, y: (plinth - i * 0.2) / 2 - 0.05, z: depth / 2 + 0.4 + i * 0.32, tint: '#d8b9a8' })

  let peak = eaves
  if (tiled) {
    // Two sloping sides of clay tiles, wide enough to cover the veranda.
    const [ox, oz] = [width / 2 + 0.7, depth / 2 + 0.75]
    const rise = oz * 0.52
    const y = eaves - 0.28
    peak = y + rise
    const slope = Math.hypot(oz, rise)
    for (const s of [1, -1]) {
      const g = face([[-ox * s, y, oz * s], [ox * s, y, oz * s], [ox * s, peak, 0], [-ox * s, peak, 0]], [[0, 0], [2 * ox, 0], [2 * ox, slope], [0, slope]])
      p.add(m.tiles(), g)
      p.add(m.plain(), face([[ox * s, y - 0.1, oz * s], [-ox * s, y - 0.1, oz * s], [-ox * s, peak - 0.1, 0], [ox * s, peak - 0.1, 0]], [[0, 0], [1, 0], [1, 1], [0, 1]]), { tint: '#5b4433' })
      p.add(m.plain(), box(2 * ox, 0.2, 0.06), { y: y - 0.04, z: oz * s, tint: '#6a4630' })
      // Sloping boards at the gable ends.
      for (const e of [-ox, ox]) p.add(m.plain(), box(0.06, 0.22, slope), { x: e, y: (y + peak) / 2 - 0.03, z: (oz / 2) * s, rx: Math.atan2(rise, oz) * s, tint: '#6a4630' })
      // Wall between the top of the walls and the roof.
      const w = (width / 2) * s
      const g2 = (z: number) => peak - 0.12 - (Math.abs(z) / oz) * rise
      const [z0, z1] = [front, back]
      p.add(m.plaster(), face(s > 0 ? [[w, eaves - 0.02, z0], [w, eaves - 0.02, z1], [w, g2(0), 0]] : [[w, eaves - 0.02, z1], [w, eaves - 0.02, z0], [w, g2(0), 0]], [[0, 0], [z0 - z1, 0], [z0, g2(0) - eaves]]), { tint: style.wall })
      p.add(m.plain(), new TorusGeometry(0.3, 0.05, 8, 24), { x: w + 0.03 * s, y: eaves + rise * 0.28, ry: Math.PI / 2, tint: style.wood })
    }
    p.add(m.tiles(), tube(0.15, 0.15, 2 * ox, 10), { y: peak + 0.02, rz: Math.PI / 2 })
  } else {
    p.add(m.concrete(), box(width + 1.3, 0.16, depth + 1.3), { y: eaves + 0.06, tint: '#eeeadf' })
    p.add(m.plaster(), box(width + 1.34, 0.24, 0.06), { y: eaves + 0.08, z: depth / 2 + 0.65, tint: style.trim })
    const wallTop = eaves + 0.14
    for (const s of [-1, 1]) {
      p.add(m.plaster(), box(width + 0.3, 0.85, 0.16), { y: wallTop + 0.42, z: s * (depth / 2 + 0.07), tint: style.wall })
      p.add(m.plaster(), box(0.16, 0.85, depth + 0.3), { x: s * (width / 2 + 0.07), y: wallTop + 0.42, tint: style.wall })
      p.add(m.concrete(), box(width + 0.42, 0.08, 0.28), { y: wallTop + 0.88, z: s * (depth / 2 + 0.07), tint: style.trim })
      p.add(m.concrete(), box(0.28, 0.08, depth + 0.42), { x: s * (width / 2 + 0.07), y: wallTop + 0.88, tint: style.trim })
    }
    // Stair room and a black water tank on the roof.
    const room = Math.min(3, width * 0.25)
    p.add(m.plaster(), box(room, 2.4, room), { x: width / 2 - room / 2 - 0.3, y: wallTop + 1.2, z: back + room / 2 + 0.3, tint: style.wall })
    p.add(m.concrete(), box(room + 0.5, 0.12, room + 0.5), { x: width / 2 - room / 2 - 0.3, y: wallTop + 2.45, z: back + room / 2 + 0.3, tint: '#eeeadf' })
    const [tx, tz] = [-width / 2 + 1.4, back + 1.5]
    p.add(m.concrete(), box(1.5, 0.5, 1.5), { x: tx, y: wallTop + 0.25, z: tz })
    p.add(m.plain(), tube(0.56, 0.6, 1.15, 24), { x: tx, y: wallTop + 1.07, z: tz, tint: '#1d2123' })
    for (const dy of [0.7, 1.0, 1.3]) p.add(m.plain(), new TorusGeometry(0.6, 0.035, 6, 28), { x: tx, y: wallTop + dy, z: tz, rx: Math.PI / 2, tint: '#1d2123' })
    p.add(m.plain(), tube(0.24, 0.5, 0.2, 24), { x: tx, y: wallTop + 1.74, z: tz, tint: '#1d2123' })
    p.add(m.plain(), tube(0.22, 0.22, 0.08, 20), { x: tx, y: wallTop + 1.86, z: tz, tint: '#1d2123' })
    peak = wallTop + 2.5
  }

  // Name board above the veranda.
  const long = Math.min(width * 0.72, 7.5)
  const words = lettering([model.name.toUpperCase()], 1024, 128, '#ffffff', '#1f4f7c')
  const paint = new MeshStandardMaterial({ map: words, roughness: 0.6 })
  const boardY = plinth + storey * floors - (tiled ? 0.98 : 0.2) + (tiled ? 0 : 0.78)
  const boardZ = depth / 2 + (tiled ? 0.12 : 0.2)
  p.add(m.plain(), box(long + 0.14, long / 8 + 0.14, 0.05), { y: boardY, z: boardZ, tint: '#e9e4d6' })
  return {
    radius: Math.hypot(width, depth) / 2 + 1.6, height: peak,
    finish(group: Group, nature: Nature) {
      const board = new Mesh(new PlaneGeometry(long, long / 8), paint)
      board.position.set(0, boardY, boardZ + 0.03)
      board.receiveShadow = true
      group.add(board)
      group.userData.own = [paint, words]
      const [x, z] = [width / 2 + 5, depth / 2 + 4]
      nature.palms(group, [[x, -z + 2], [-x, -z + 0.5], [-x + 1.5, z + 1], [x - 4, -z - 2]], random)
      nature.grass(group, 90, [width / 2 + 7, depth / 2 + 7], 0.8, random)
    },
  }
}
