import {
  BoxGeometry, CircleGeometry, CylinderGeometry, DoubleSide, Group, LatheGeometry, Mesh, MeshBasicMaterial,
  MeshLambertMaterial, RingGeometry, Vector2, type BufferGeometry, type Material,
} from 'three'
import { conditionColor } from '@/shared/labels'
import type { AssetModel, ModelType } from '../api'

/* Simple shapes in metres. x = east, y = up, z = south. Replace with real models later. */
const paint = (color: string) => new MeshLambertMaterial({ color, side: DoubleSide })

function part(group: Group, geometry: BufferGeometry, material: Material, x = 0, y = 0, z = 0) {
  const mesh = new Mesh(geometry, material)
  mesh.position.set(x, y, z)
  group.add(mesh)
  return mesh
}

function tank(g: Group) {
  const concrete = paint('#c9d0cd')
  for (const [x, z] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) part(g, new CylinderGeometry(0.35, 0.4, 9, 10), concrete, x, 4.5, z)
  for (const y of [3, 6]) {
    for (const s of [-3, 3]) {
      part(g, new BoxGeometry(6, 0.35, 0.35), concrete, 0, y, s)
      part(g, new BoxGeometry(0.35, 0.35, 6), concrete, s, y, 0)
    }
  }
  part(g, new CylinderGeometry(5, 5, 0.4, 32), concrete, 0, 9, 0)
  part(g, new CylinderGeometry(4.6, 4.6, 4, 32), paint('#4f9fc4'), 0, 11.2, 0)
  part(g, new CylinderGeometry(0.6, 4.8, 1.2, 32), paint('#e6ebe8'), 0, 13.8, 0)
}

function building(g: Group) {
  part(g, new BoxGeometry(16, 4.5, 10), paint('#ead9b8'), 0, 2.25, 0)
  part(g, new BoxGeometry(17.2, 0.5, 11.2), paint('#a4573d'), 0, 4.75, 0)
  part(g, new BoxGeometry(5, 0.3, 2.6), paint('#a4573d'), 0, 3.2, 6.2)
  part(g, new BoxGeometry(1.6, 2.6, 0.2), paint('#5a4030'), 0, 1.3, 5.05)
  for (const x of [-5.5, 5.5]) part(g, new BoxGeometry(2.2, 1.4, 0.2), paint('#6fa3b8'), x, 2.4, 5.05)
}

function pond(g: Group) {
  // Cross-section of the raised edge, turned around the centre.
  const bank = [[21, 0], [18.5, 2], [16.5, 2], [14.5, 0.3]].map(([x, y]) => new Vector2(x, y))
  const edge = part(g, new LatheGeometry(bank, 48), paint('#a98a5b'))
  const water = part(g, new CircleGeometry(16, 48), paint('#3f8fa8'), 0, 0.9, 0)
  water.rotation.x = -Math.PI / 2
  edge.scale.x = 1.35
  water.scale.x = 1.35
}

function streetlight(g: Group) {
  const steel = paint('#6a777a')
  part(g, new CylinderGeometry(0.16, 0.24, 8, 10), steel, 0, 4, 0)
  part(g, new BoxGeometry(2.4, 0.18, 0.18), steel, 1.1, 8, 0)
  part(g, new BoxGeometry(1.1, 0.22, 0.6), new MeshBasicMaterial({ color: '#ffe9a3' }), 2.1, 7.85, 0)
}

const builders: Record<ModelType, (g: Group) => void> = { tank, building, pond, streetlight }
/** Thin models are drawn larger than life so they can be seen from the opening view. */
const boost: Record<ModelType, number> = { tank: 1.7, building: 1.3, pond: 0.8, streetlight: 2.2 }
/** Radius of the coloured ground ring, and the height of the click area. */
const sizes: Record<ModelType, [radius: number, height: number]> = { tank: [8, 14], building: [12, 6], pond: [30, 2.5], streetlight: [3.5, 9] }

export function buildModel(model: AssetModel): Group {
  const group = new Group()
  builders[model.type](group)
  const [radius, height] = sizes[model.type]
  const ring = part(group, new RingGeometry(radius, radius * 1.14, 48), new MeshBasicMaterial({ color: conditionColor[model.condition], side: DoubleSide }), 0, 0.15, 0)
  ring.rotation.x = -Math.PI / 2
  // Unseen cylinder that makes thin models, such as poles, easy to tap.
  part(group, new CylinderGeometry(radius, radius, height, 16), new MeshBasicMaterial({ colorWrite: false, depthWrite: false }), 0, height / 2, 0)
  group.rotation.y = (-model.rotation * Math.PI) / 180
  group.userData = { assetId: model.assetId, boost: boost[model.type] }
  return group
}
