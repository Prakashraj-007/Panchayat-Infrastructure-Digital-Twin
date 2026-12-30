import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, Group, IcosahedronGeometry, InstancedMesh, Matrix4, PlaneGeometry, Quaternion, TubeGeometry, Vector3 } from 'three'
import { Parts, type P2 } from './geometry'
import type { Materials } from './materials'

const LEAVES = 24

/** A drooping leaf, folded along its stem. */
function leaf(turn: number, start: number, length: number) {
  const steps = 7
  const spine: [number, number][] = [[0.1, 0]]
  let angle = start
  for (let i = 1; i <= steps; i++) {
    const [out, up] = spine[i - 1]
    spine.push([out + Math.cos(angle) * (length / steps), up + Math.sin(angle) * (length / steps)])
    angle -= 1.75 / steps
  }
  const position: number[] = []
  const normal: number[] = []
  const uv: number[] = []
  const point = (i: number, side: number) => {
    const [out, up] = spine[i]
    const across = side * length * 0.17
    const x = Math.cos(turn) * out - Math.sin(turn) * across
    const z = Math.sin(turn) * out + Math.cos(turn) * across
    const y = up - Math.abs(side) * length * 0.075
    position.push(x, y, z)
    // Normals point away from the crown, which gives soft, leafy light.
    const n = new Vector3(x * 0.35, 1, z * 0.35).normalize()
    normal.push(n.x, n.y, n.z)
    uv.push(0.5 + side / 2, i / steps)
  }
  for (let i = 0; i < steps; i++) {
    for (const [a, b] of [[-1, 0], [0, 1]]) {
      point(i, a); point(i, b); point(i + 1, b)
      point(i, a); point(i + 1, b); point(i + 1, a)
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(position, 3))
  g.setAttribute('normal', new Float32BufferAttribute(normal, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  return g
}

/** One coconut palm and one tuft of grass, drawn many times. They are decoration, not recorded assets. */
export function createNature(m: Materials) {
  const HEIGHT = 8.5
  const trunkLine = new CatmullRomCurve3([new Vector3(0, -0.2, 0), new Vector3(0.25, HEIGHT * 0.3, 0.05), new Vector3(0.75, HEIGHT * 0.7, 0.1), new Vector3(1.25, HEIGHT, 0.1)])
  const trunk = new TubeGeometry(trunkLine, 14, 0.17, 8)
  const p = trunk.getAttribute('position')
  const v = new Vector3()
  for (let i = 0; i < p.count; i++) {
    // Thick at the foot, thin at the top, with a ring where each old leaf fell.
    const t = Math.floor(i / 9) / 14
    const centre = trunkLine.getPointAt(t)
    v.fromBufferAttribute(p, i).sub(centre).multiplyScalar((t < 0.1 ? 1.5 - t * 4 : 1.1) - t * 0.35 + (Math.floor(i / 9) % 2) * 0.05).add(centre)
    p.setXYZ(i, v.x, v.y, v.z)
  }
  const palm = new Parts().add(m.concrete(), trunk, { tint: '#a08a70' })
  for (let i = 0; i < LEAVES; i++) palm.add(m.leaf(), leaf(i * 2.4, 0.86 - (i / LEAVES) * 1.25, 3.1 + ((i * 7) % 5) * 0.16), { x: 1.25, y: HEIGHT, z: 0.1 })
  for (let i = 0; i < 7; i++) palm.add(m.concrete(), new IcosahedronGeometry(0.15, 1), { x: 1.25 + Math.cos(i * 0.9) * 0.27, y: HEIGHT - 0.24 - (i % 2) * 0.12, z: 0.1 + Math.sin(i * 0.9) * 0.27, tint: i % 3 ? '#8f9a3c' : '#c08a3a' })
  const tuft = new Parts()
  for (const ry of [0.3, 1.35, 2.4]) {
    // Both sides are separate faces, so that both can be lit from above.
    for (const back of [0, Math.PI]) tuft.add(m.tuft(), new PlaneGeometry(0.62, 0.42), { y: 0.19, ry: ry + back })
  }
  // Lit from above like the ground around it, or the upright blades would look dark.

  const shapes = { palm: palm.build(), tuft: tuft.build() }
  for (const child of shapes.tuft.children) {
    const n = (child as unknown as { geometry: BufferGeometry }).geometry.getAttribute('normal')
    for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0)
  }

  function plant(group: Group, kind: keyof typeof shapes, places: { at: P2; size: number; turn: number }[]) {
    if (!places.length) return
    for (const child of shapes[kind].children) {
      const { geometry, material } = child as unknown as { geometry: BufferGeometry; material: Parameters<Parts['add']>[0] }
      const many = new InstancedMesh(geometry, material, places.length)
      places.forEach(({ at: [x, z], size, turn }, i) => many.setMatrixAt(i, new Matrix4().compose(new Vector3(x, 0, z), new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), turn), new Vector3(size, size, size))))
      many.castShadow = kind === 'palm'
      many.receiveShadow = kind === 'tuft'
      many.userData.shared = true // the geometry belongs to every palm
      group.add(many)
    }
  }

  return {
    palms: (group: Group, spots: P2[], random: () => number) => plant(group, 'palm', spots.map((at) => ({ at, size: 0.85 + random() * 0.4, turn: random() * 6.28 }))),
    /** Grass in an oval ring around the middle. */
    grass(group: Group, count: number, [rx, rz]: P2, inner: number, random: () => number) {
      plant(group, 'tuft', Array.from({ length: count }, () => {
        const a = random() * 6.28
        const r = inner + (1 - inner) * random()
        return { at: [Math.cos(a) * rx * r, Math.sin(a) * rz * r] as P2, size: 0.6 + random() * 0.7, turn: random() * 3 }
      }))
    },
    grassAt: (group: Group, spots: P2[], random: () => number) => plant(group, 'tuft', spots.map((at) => ({ at, size: 0.5 + random() * 0.6, turn: random() * 3 }))),
    dispose: () => Object.values(shapes).forEach((s) => s.children.forEach((c) => (c as unknown as { geometry: BufferGeometry }).geometry.dispose())),
  }
}
export type Nature = ReturnType<typeof createNature>
