import { CircleGeometry, Color, ConeGeometry, Float32BufferAttribute, Path, Shape, ShapeGeometry, type Group } from 'three'
import type { AssetModel } from '../api'
import { offsetPath, sweep, type P2, type Parts } from './geometry'
import type { Materials } from './materials'
import type { Nature } from './nature'
import { pondArea, written } from './sizes'

const areaOf = (path: P2[]) => path.reduce((sum, [x, z], i) => {
  const [nx, nz] = path[(i + 1) % path.length]
  return sum + (x * nz - nx * z) / 2
}, 0)

/** The outline when the record has only a position: rounded, with the recorded area. */
export function standardPond(model: AssetModel, random: () => number): P2[] {
  const built = /stone|step/i.test(written(model.specs, 'embankment'))
  const [a, b] = [random() * 6, random() * 6]
  const shape = Array.from({ length: 64 }, (_, i): P2 => {
    const t = (i / 64) * 2 * Math.PI
    const power = built ? 0.42 : 0.85
    const wave = built ? 1 : 1 + 0.07 * Math.sin(2 * t + a) + 0.05 * Math.sin(3 * t + b)
    const round = (v: number) => Math.sign(v) * Math.abs(v) ** power
    return [round(Math.cos(t)) * 1.3 * wave, round(Math.sin(t)) * wave]
  })
  const k = Math.sqrt(pondArea(model) / Math.abs(areaOf(shape)))
  return shape.map(([x, z]) => [x * k, z * k])
}

/** Pond below ground level, inside a grassy bank or stone steps. `outline` is the top of the inner edge. */
export function buildPond(model: AssetModel, drawn: P2[], p: Parts, m: Materials, random: () => number) {
  // Clockwise from above, so that "right" is always towards the water.
  const outline = areaOf(drawn) > 0 ? drawn : [...drawn].reverse()
  const size = Math.sqrt(Math.abs(areaOf(outline)))
  const k = Math.min(1, size / 22) // small ponds get a narrower bank
  const built = /stone|step/i.test(written(model.specs, 'embankment'))
  const closed = true
  const level = -0.62 * k
  let shore: number

  if (built) {
    p.add(m.grass(), sweep(outline, [[-7.5 * k, 0.02], [-4.5 * k, 0.02], [-2.4 * k, 0.02]], { closed, alpha: [0, 1, 1] }))
    p.add(m.stone(), sweep(outline, [[-2.6 * k, 0], [-2.6 * k, 0.6 * k], [-2.1 * k, 0.6 * k], [-2.1 * k, 0.32 * k]], { closed }))
    p.add(m.pavers(), sweep(outline, [[-2.1 * k, 0.32 * k], [0, 0.32 * k]], { closed, tint: '#d9cfc0' }))
    // Steps down to the water, each a little darker.
    const [tread, drop] = [0.42 * k, 0.24 * k]
    for (let i = 0; i < 7; i++) {
      const y = 0.32 * k - i * drop
      const wet = new Color('#ffffff').multiplyScalar(Math.max(0.35, 1 - i * 0.09)).getStyle()
      p.add(m.stone(), sweep(outline, [[i * tread, y], [i * tread, y - drop], [(i + 1) * tread, y - drop]], { closed, tint: wet }))
    }
    shore = 3.4 * tread
  } else {
    p.add(m.grass(), sweep(outline, [[-9 * k, 0.02], [-6 * k, 0.02], [-3.6 * k, 0.02]], { closed, alpha: [0, 1, 1] }))
    p.add(m.bank(), sweep(outline, [[-4 * k, 0], [-2.7 * k, 0.72 * k], [-1.9 * k, 0.86 * k]], { closed }))
    p.add(m.bank(), sweep(outline, [[-1.9 * k, 0.86 * k], [-0.7 * k, 0.86 * k]], { closed, tint: '#e8c9a4' }))
    p.add(m.bank(), sweep(outline, [[-0.7 * k, 0.86 * k], [0, 0.66 * k], [1.1 * k, -0.2 * k]], { closed }))
    p.add(m.bank(), sweep(outline, [[1.1 * k, -0.2 * k], [2.4 * k, -1.1 * k]], { closed, tint: '#8d7358' }))
    shore = 1.65 * k
  }

  const edge = offsetPath(outline, shore, closed)
  const shape = new Shape()
  edge.forEach(([x, z], i) => (i ? shape.lineTo(x, -z) : shape.moveTo(x, -z)))
  // A second outline inside gives the water points in the middle, for its deeper colour there.
  const deepLine = offsetPath(outline, shore + size * 0.12, closed)
  const hole = new Path()
  deepLine.forEach(([x, z], i) => (i ? hole.lineTo(x, -z) : hole.moveTo(x, -z)))
  const inner = new Shape(hole.getPoints())
  shape.holes.push(hole)
  const [shallow, deep] = [new Color('#5d7350'), new Color('#24483f')]
  const water = (s: Shape, tint: (x: number, y: number) => Color) => {
    const g = new ShapeGeometry(s)
    const at = g.getAttribute('position')
    const colors: number[] = []
    for (let i = 0; i < at.count; i++) colors.push(...tint(at.getX(i), at.getY(i)).toArray())
    g.setAttribute('color', new Float32BufferAttribute(colors, 3))
    p.add(m.water(), g.rotateX(-Math.PI / 2), { y: level })
  }
  const onDeepLine = new Set(deepLine.map(([x, z]) => `${x.toFixed(2)},${(-z).toFixed(2)}`))
  water(shape, (x, y) => (onDeepLine.has(`${x.toFixed(2)},${y.toFixed(2)}`) ? deep : shallow))
  water(inner, () => deep)

  if (/lotus/i.test(model.name)) {
    for (let i = 0; i < 90; i++) {
      const [ex, ez] = edge[Math.floor(random() * edge.length)]
      const t = 0.62 + random() * 0.32
      const [x, z, r] = [ex * t, ez * t, 0.28 + random() * 0.3]
      p.add(m.plain(), new CircleGeometry(r, 14, random() * 6, 5.9), { x, y: level + 0.02 + random() * 0.015, z, rx: -Math.PI / 2, tint: random() < 0.5 ? '#4f7d3a' : '#6a934a' })
      if (i % 5) continue
      for (let j = 0; j < 7; j++) p.add(m.plain(), new ConeGeometry(0.07, 0.3, 5), { x: x + Math.cos(j * 0.9) * 0.09, y: level + 0.24, z: z + Math.sin(j * 0.9) * 0.09, rz: -Math.cos(j * 0.9) * 0.55, rx: Math.sin(j * 0.9) * 0.55, tint: j % 2 ? '#e58fb0' : '#f3bfd2' })
    }
  }

  const beyond = offsetPath(outline, -(built ? 4.6 : 5.6) * k, closed)
  return {
    outline, edge: -(built ? 3.1 : 4.5) * k, reach: -3 * k, height: 1.2,
    finish(group: Group, nature: Nature) {
      const palms = Math.min(9, Math.max(3, Math.round(size / 7)))
      const spots = Array.from({ length: palms }, (_, i) => beyond[Math.floor(((i + random() * 0.6) / palms) * beyond.length) % beyond.length])
      nature.palms(group, spots, random)
      const verge = offsetPath(outline, -(built ? 3.4 : 4.2) * k, closed)
      nature.grassAt(group, Array.from({ length: 130 }, () => {
        const [x, z] = verge[Math.floor(random() * verge.length)]
        return [x + (random() - 0.5) * 2.2 * k, z + (random() - 0.5) * 2.2 * k] as P2
      }), random)
    },
  }
}
