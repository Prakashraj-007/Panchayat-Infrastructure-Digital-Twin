import { CatmullRomCurve3, PlaneGeometry, TubeGeometry, Vector3, type Group } from 'three'
import type { AssetModel } from '../api'
import { box, patch, tube, type Parts } from './geometry'
import type { Materials } from './materials'
import type { Nature } from './nature'
import { poleSize, written } from './sizes'

/** Steel pole with an LED lamp. Solar lights also get a panel and a battery box. */
export function buildStreetlight(model: AssetModel, p: Parts, m: Materials, random: () => number) {
  const { height } = poleSize(model)
  const solar = /solar/i.test(`${written(model.specs, 'power')} ${model.name}`)
  const steel = '#a9b2b4'
  p.add(m.grass(), patch(4.6, 4.6, 0.02, random, '#ffffff', 0.4))
  p.add(m.concrete(), tube(0.34, 0.4, 0.45, 20), { y: 0.22, shade: (y) => 0.65 + y * 0.7 })
  p.add(m.metal(), box(0.42, 0.03, 0.42), { y: 0.46, tint: '#7d8789' })
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) p.add(m.metal(), tube(0.018, 0.018, 0.1, 6), { x: x * 0.16, y: 0.52, z: z * 0.16, tint: '#4c5557' })
  p.add(m.metal(), tube(0.055, 0.1, height - 0.46, 10), { y: 0.46 + (height - 0.46) / 2, tint: steel, shade: (y) => 0.75 + Math.min(0.25, y * 0.1) })
  p.add(m.metal(), box(0.2, 0.42, 0.13), { y: 1.45, z: 0.13, tint: '#5f6a6d' })
  p.add(m.plain(), box(0.1, 0.1, 0.005), { y: 1.52, z: 0.198, tint: '#f1c40f' })
  for (const y of [0.9, 1.9]) p.add(m.metal(), tube(0.1, 0.1, 0.05, 12), { y, tint: '#7d8789' })

  // Curved arm and lamp.
  const reach = 1.5
  const tip = new Vector3(reach, height + 0.42, 0)
  p.add(m.metal(), new TubeGeometry(new CatmullRomCurve3([new Vector3(0, height - 0.55, 0), new Vector3(0.08, height, 0), new Vector3(0.55, height + 0.32, 0), tip]), 20, 0.035, 8), { tint: steel })
  p.add(m.metal(), tube(0.075, 0.075, 0.1, 12), { y: height - 0.02, tint: '#7d8789' })
  const head = { x: reach + 0.28, y: tip.y + 0.03, z: 0, rz: 0.1 }
  p.add(m.metal(), box(0.68, 0.07, 0.28), { ...head, tint: '#59656a' })
  p.add(m.metal(), box(0.3, 0.06, 0.2), { ...head, x: head.x - 0.12, y: head.y + 0.055, tint: '#4b565b' })
  for (let i = 0; i < 7; i++) p.add(m.metal(), box(0.012, 0.045, 0.24), { ...head, x: head.x + 0.08 + i * 0.035, y: head.y + 0.06 + i * 0.003, tint: '#59656a' })
  p.add(m.lamp(), box(0.42, 0.015, 0.2), { ...head, x: head.x + 0.08, y: head.y - 0.034, tint: '#fdf3d6' })
  p.add(m.pool(), new PlaneGeometry(height * 2, height * 2).rotateX(-Math.PI / 2), { x: head.x, y: 0.05 })

  if (solar) {
    const at = { x: -0.1, y: height + 0.75, z: 0.1, rx: 0.32 }
    p.add(m.metal(), tube(0.035, 0.035, 0.9, 8), { y: height + 0.3, tint: steel })
    p.add(m.metal(), box(1.24, 0.04, 0.84), { ...at, tint: '#c5cccd' })
    p.add(m.glass(), box(1.18, 0.012, 0.78), { ...at, y: at.y + 0.022, z: at.z + 0.007, tint: '#14264d' })
    for (let i = 1; i < 6; i++) p.add(m.metal(), box(0.008, 0.008, 0.78), { ...at, x: at.x - 0.59 + i * 0.197, y: at.y + 0.03, z: at.z + 0.01, tint: '#a9b2b4' })
    p.add(m.metal(), box(0.34, 0.3, 0.24), { y: height - 0.9, z: 0.18, tint: '#d8dcda' })
  }
  return {
    radius: 1.7, height: height + 1,
    finish: (group: Group, nature: Nature) => nature.grass(group, 16, [3.2, 3.2], 0.3, random),
  }
}
