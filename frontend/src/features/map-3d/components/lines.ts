import type { Group } from 'three'
import type { AssetModel } from '../api'
import { box, extended, offsetPath, pathLength, pieceOf, pointAlong, sweep, type P2, type Parts } from './geometry'
import type { Materials } from './materials'
import type { Nature } from './nature'
import { drainSize, roadSize, written } from './sizes'

/** Grass beside a line, on the first few hundred metres so that a long road stays light. */
function tufts(path: P2[], near: number, far: number, random: () => number, most: number): P2[] {
  const length = Math.min(pathLength(path), 600)
  return Array.from({ length: Math.min(most, Math.round(length / 1.6)) }, () => {
    const at = pointAlong(path, 0.1 + random() * (length - 0.2))
    const side = (near + random() * (far - near)) * (random() < 0.5 ? -1 : 1)
    return [at.x + Math.cos(at.ry) * side, at.z - Math.sin(at.ry) * side] as P2
  })
}

export function buildRoad(model: AssetModel, path: P2[], p: Parts, m: Materials, random: () => number) {
  const { width } = roadSize(model)
  const half = width / 2
  const kind = written(model.specs, 'surface')
  const material = /paver|block/i.test(kind) ? m.pavers() : /concrete|cement/i.test(kind) ? m.cementRoad() : m.asphalt()
  p.add(m.grass(), sweep(path, [[-half - 3.4, 0.02], [-half - 1.8, 0.02], [half + 1.8, 0.02], [half + 3.4, 0.02]], { alpha: [0, 1, 1, 0] }))
  p.add(m.soil(), sweep(path, [[-half - 1.5, 0.03], [-half - 0.6, 0.03], [half + 0.6, 0.03], [half + 1.5, 0.03]], { alpha: [0, 1, 1, 0] }))
  // Slightly higher in the middle, so rain runs off.
  p.add(material, sweep(path, [[-half - 0.12, 0], [-half, 0.09], [0, 0.15], [half, 0.09], [half + 0.12, 0]]))
  return {
    reach: half + 1, height: 2, edge: half + 0.45,
    finish: (group: Group, nature: Nature) => nature.grassAt(group, tufts(path, half + 1.3, half + 2.8, random, 260), random),
  }
}

/** Concrete drain sunk into the ground: open, or closed with slabs and a grating every 12 metres. */
export function buildDrain(model: AssetModel, path: P2[], p: Parts, m: Materials, random: () => number) {
  const { width, depth } = drainSize(model)
  const covered = /cover|closed/i.test(written(model.specs, 'type'))
  const half = width / 2
  const lip = Math.max(0.13, width * 0.16)
  const rim = 0.1
  const length = pathLength(path)
  const beside = half + lip

  // The map itself is flat, so an unseen cover beside the drain hides its outside.
  const reach = beside + depth * 5
  const long = extended(path, depth * 5)
  p.add(m.cover(), sweep(long, [[-reach, 0], [-beside + 0.01, 0]]))
  p.add(m.cover(), sweep(long, [[beside - 0.01, 0], [reach, 0]]))
  for (const [a, b] of [[long[0], path[0]], [path[path.length - 1], long[long.length - 1]]]) p.add(m.cover(), sweep([a, b], [[-beside, 0], [beside, 0]]))

  p.add(m.grass(), sweep(path, [[-beside - 2.2, 0.02], [-beside - 0.9, 0.02], [-beside, 0.02]], { alpha: [0, 1, 1] }))
  p.add(m.grass(), sweep(path, [[beside, 0.02], [beside + 0.9, 0.02], [beside + 2.2, 0.02]], { alpha: [1, 1, 0] }))
  p.add(m.soil(), sweep(path, [[-beside - 0.7, 0.03], [-beside, 0.03]], { alpha: [0, 1] }))
  p.add(m.soil(), sweep(path, [[beside, 0.03], [beside + 0.7, 0.03]], { alpha: [1, 0] }))

  // Rims, then the inside: darker towards the bottom.
  const outline = (points: [number, number][], tint = '#ffffff') => p.add(m.concrete(), sweep(path, points, { tint }))
  outline([[-beside, 0], [-beside, rim], [-half, rim]])
  outline([[half, rim], [beside, rim], [beside, 0]])
  outline([[-half, rim], [-half, -depth * 0.45]], '#cfcabc')
  outline([[-half, -depth * 0.45], [-half + width * 0.1, -depth]], '#8f8a78')
  outline([[half - width * 0.1, -depth], [half, -depth * 0.45]], '#8f8a78')
  outline([[half, -depth * 0.45], [half, rim]], '#cfcabc')
  p.add(m.water(), sweep(path, [[-half + 0.02, -depth * 0.72], [half - 0.02, -depth * 0.72]], { tint: '#4a5442' }))
  for (const at of [0.03, length - 0.03]) p.add(m.concrete(), box(beside * 2, depth + rim, 0.14), { ...pointAlong(path, at), y: (rim - depth) / 2, tint: '#bdb8aa' })

  if (covered) {
    const every = 12
    const gap = Math.min(0.9, length * 0.2)
    const [low, high] = [rim, rim + 0.1]
    for (let from = 0; from < length - 0.3; from += every) {
      const to = Math.min(length, from + every - gap)
      const piece = pieceOf(path, from, to)
      if (piece.length < 2) continue
      const w = half + lip * 0.75
      p.add(m.slabs(), sweep(piece, [[-w, low], [-w, high], [w, high], [w, low]]))
      for (const d of [from + 0.01, to - 0.01]) p.add(m.concrete(), box(w * 2, high - low, 0.02), { ...pointAlong(path, Math.min(length - 0.06, Math.max(0.06, d))), y: (low + high) / 2 })
      if (to + gap > length || from > 720) continue
      // Iron grating over the opening.
      for (let i = 0; i <= 7; i++) p.add(m.metal(), box(width + lip * 0.8, 0.035, 0.035), { ...pointAlong(path, to + (gap / 7) * i), y: rim + 0.03, tint: '#5d5a55' })
      for (const s of [-1, 1]) p.add(m.metal(), sweep(offsetPath(pieceOf(path, to, to + gap), s * (half + lip * 0.3)), [[-0.03, rim + 0.055], [0.03, rim + 0.055]], { tint: '#5d5a55' }))
    }
  }
  return {
    reach: Math.max(1.4, beside + 0.8), height: 1.2, edge: beside + 0.75,
    finish: (group: Group, nature: Nature) => nature.grassAt(group, tufts(path, beside + 0.45, beside + 1.7, random, 320), random),
  }
}
