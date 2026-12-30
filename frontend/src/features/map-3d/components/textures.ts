import { CanvasTexture, DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, RGBAFormat, SRGBColorSpace, type Texture } from 'three'

/* Surfaces are painted by code when first needed, so no picture files have to be downloaded. */
const S = 512
type Rgb = [number, number, number]
type Field = (x: number, y: number) => number

/** Cloudy noise from 0 to 1 that repeats without a seam. */
function noise(seed: number, cells: number, octaves: number): Field {
  const hash = (x: number, y: number, o: number) => {
    let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed + o * 101, 1274126177)
    h = Math.imul(h ^ (h >>> 13), 1103515245)
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296
  }
  const out = new Float32Array(S * S)
  let size = 1
  let total = 0
  for (let o = 0, n = cells; o < octaves; o++, n *= 2, size /= 2) {
    total += size
    const grid = new Float32Array(n * n)
    for (let i = 0; i < grid.length; i++) grid[i] = hash(i % n, Math.floor(i / n), o)
    for (let y = 0; y < S; y++) {
      const fy = (y / S) * n
      const y0 = Math.floor(fy)
      const ty = (fy - y0) ** 2 * (3 - 2 * (fy - y0))
      const [r0, r1] = [y0 * n, ((y0 + 1) % n) * n]
      for (let x = 0; x < S; x++) {
        const fx = (x / S) * n
        const x0 = Math.floor(fx)
        const tx = (fx - x0) ** 2 * (3 - 2 * (fx - x0))
        const x1 = (x0 + 1) % n
        const a = grid[r0 + x0] + (grid[r0 + x1] - grid[r0 + x0]) * tx
        const b = grid[r1 + x0] + (grid[r1 + x1] - grid[r1 + x0]) * tx
        out[y * S + x] += (a + (b - a) * ty) * size
      }
    }
  }
  for (let i = 0; i < out.length; i++) out[i] /= total
  return (x, y) => out[(y & (S - 1)) * S + (x & (S - 1))]
}

let fields: { cloud: Field; grain: Field; speck: Field } | undefined
const getFields = () => (fields ??= { cloud: noise(1, 4, 5), grain: noise(2, 32, 4), speck: noise(3, 256, 1) })

const mix = (a: number, b: number, t: number) => a + (b - a) * Math.min(1, Math.max(0, t))
const blend = (a: Rgb, b: Rgb, t: number): Rgb => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
const bright = (c: Rgb, k: number): Rgb => [c[0] * k, c[1] * k, c[2] * k]

function texture(data: Uint8Array<ArrayBuffer>, metres: number, color: boolean) {
  const t = new DataTexture(data, S, S, RGBAFormat)
  t.wrapS = t.wrapT = RepeatWrapping
  t.magFilter = LinearFilter
  t.minFilter = LinearMipmapLinearFilter
  t.generateMipmaps = true
  t.anisotropy = 8
  if (color) t.colorSpace = SRGBColorSpace
  t.repeat.setScalar(1 / metres)
  t.needsUpdate = true
  return t
}

function bumps(height: Field, strength: number, metres: number) {
  const data = new Uint8Array(S * S * 4)
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const dx = (height(x - 1, y) - height(x + 1, y)) * strength
      const dy = (height(x, y - 1) - height(x, y + 1)) * strength
      const l = Math.hypot(dx, dy, 1)
      data.set([(dx / l) * 127 + 128, (dy / l) * 127 + 128, (1 / l) * 127 + 128, 255], (y * S + x) * 4)
    }
  }
  return texture(data, metres, false)
}

/** `metres` is the real size one copy of the picture covers. */
function surface(metres: number, color: (x: number, y: number) => Rgb, height: Field, strength: number) {
  const data = new Uint8Array(S * S * 4)
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const [r, g, b] = color(x, y)
      data.set([Math.min(255, r), Math.min(255, g), Math.min(255, b), 255], (y * S + x) * 4)
    }
  }
  return { map: texture(data, metres, true), normalMap: bumps(height, strength, metres) }
}

/** Joints of a wall or floor laid in rows. Gives the stone's number, and the distance to its nearest edge in pixels. */
function laid(x: number, y: number, w: number, h: number, shift: number) {
  const row = Math.floor(y / h)
  const sx = (x + row * shift) % S
  const column = Math.floor(sx / w)
  const [ix, iy] = [sx - column * w, y - row * h]
  return { id: row * 31 + column * 17, edge: Math.min(ix, iy, w - ix, h - iy) }
}

export const concrete = () => {
  const { cloud, grain, speck } = getFields()
  // Shuttering lines every metre, and rain streaks that run down.
  const line = (y: number) => (y % 128 < 2 ? 1 : 0)
  return surface(4, (x, y) => {
    const streak = cloud(x * 6, y >> 1)
    const k = 0.8 + cloud(x, y) * 0.3 + (grain(x, y) - 0.5) * 0.16 + (speck(x, y) - 0.5) * 0.08 - Math.max(0, streak - 0.55) * 0.55 - line(y) * 0.12
    return bright(blend([196, 192, 181], [166, 160, 146], grain(x + 90, y)), k)
  }, (x, y) => grain(x, y) * 0.7 + speck(x, y) * 0.3 - line(y) * 0.5 - (speck(x + 7, y + 3) > 0.985 ? 1 : 0), 1.1)
}

/** Nearly white, because the paint colour comes from the model. */
export const plaster = () => {
  const { cloud, grain, speck } = getFields()
  return surface(3, (x, y) => {
    const k = 0.93 + (cloud(x, y) - 0.5) * 0.16 + (grain(x, y) - 0.5) * 0.06 - Math.max(0, cloud(x * 8, y >> 1) - 0.6) * 0.3
    return bright([250, 249, 244], k)
  }, (x, y) => grain(x, y) * 0.6 + speck(x, y) * 0.4, 0.5)
}

export const grass = () => {
  const { cloud, grain, speck } = getFields()
  return surface(5, (x, y) => {
    const green = blend([74, 92, 38], [118, 128, 58], grain(x, y))
    const soil: Rgb = [150, 112, 78]
    const c = blend(green, soil, (cloud(x, y) - 0.56) * 7)
    return bright(c, 0.72 + speck(x, y) * 0.5)
  }, (x, y) => speck(x, y) + grain(x, y), 1.6)
}

/** Dry and green grassland with bare soil, seen from further away. */
export const land = () => {
  const { cloud, grain, speck } = getFields()
  return surface(LAND, (x, y) => {
    const green = blend([112, 126, 62], [156, 152, 88], cloud(x, y) * 1.6 - 0.3)
    const c = blend(green, [172, 138, 100], (cloud(x + 200, y + 90) - 0.6) * 6)
    return bright(c, 0.74 + grain(x, y) * 0.3 + speck(x, y) * 0.24)
  }, () => 0, 0)
}
export const LAND = 28

/** The red-brown soil of the district. */
export const soil = () => {
  const { cloud, grain, speck } = getFields()
  return surface(4, (x, y) => bright(blend([168, 118, 80], [138, 98, 68], cloud(x, y)), 0.78 + grain(x, y) * 0.28 + speck(x, y) * 0.16),
    (x, y) => grain(x, y) + speck(x, y) * 0.6, 1.4)
}

export const asphalt = () => {
  const { cloud, grain, speck } = getFields()
  return surface(3, (x, y) => {
    const stone = speck(x, y)
    return bright([96, 95, 93], 0.66 + cloud(x, y) * 0.35 + (grain(x, y) - 0.5) * 0.2 + (stone > 0.8 ? 0.35 : stone * 0.2))
  }, (x, y) => speck(x, y), 1.3)
}

export const cementRoad = () => {
  const { cloud, grain, speck } = getFields()
  // One expansion joint in each four metre slab, and a brushed finish.
  const joint = (y: number) => (y < 4 ? 1 : 0)
  return surface(4, (x, y) => bright([190, 186, 175], 0.78 + cloud(x, y) * 0.3 + (grain(x, y) - 0.5) * 0.14 + (speck(x, y) - 0.5) * 0.06 - joint(y) * 0.5),
    (x, y) => speck(x, y) * 0.5 + (y % 6 < 2 ? 0.25 : 0) - joint(y), 0.9)
}

export const pavers = () => {
  const { cloud, grain } = getFields()
  const at = (x: number, y: number) => laid(x, y, 64, 32, 32)
  return surface(1.6, (x, y) => {
    const { id, edge } = at(x, y)
    if (edge < 2) return [92, 84, 74]
    return bright(blend([176, 118, 98], [168, 160, 150], (id * 7) % 5 < 2 ? 1 : 0), 0.74 + ((id * 13) % 10) / 60 + cloud(x, y) * 0.2 + (grain(x, y) - 0.5) * 0.2)
  }, (x, y) => Math.min(1, at(x, y).edge / 5) + grain(x, y) * 0.2, 2)
}

export const stone = () => {
  const { cloud, grain, speck } = getFields()
  const at = (x: number, y: number) => laid(x + Math.round(grain(0, y >> 6) * 6), y, 128, 64, 57)
  return surface(2.4, (x, y) => {
    const { id, edge } = at(x, y)
    if (edge < 3) return bright([98, 90, 78], 0.7 + grain(x, y) * 0.4)
    return bright(blend([168, 158, 142], [138, 132, 124], ((id * 29) % 10) / 10), 0.66 + cloud(x, y) * 0.3 + grain(x, y) * 0.24 + (speck(x, y) - 0.5) * 0.12)
  }, (x, y) => Math.min(1, at(x, y).edge / 8) + grain(x, y) * 0.6, 2.4)
}

/** Mangalore clay tiles: 8 across and 8 rows in each copy. */
export const roofTiles = () => {
  const { cloud, grain } = getFields()
  const W = 64
  const height = (x: number, y: number) => {
    const row = (y & (S - 1)) % W
    const wave = Math.abs(Math.sin((((x & (S - 1)) % W) / W) * Math.PI))
    return wave * 0.8 + (1 - row / W) * 0.9 - (row > W - 5 ? 0.7 : 0)
  }
  return surface(2.2, (x, y) => {
    const id = Math.floor(x / W) * 7 + Math.floor(y / W) * 13
    const base = blend([186, 92, 58], [150, 66, 44], ((id * 37) % 11) / 11)
    const k = 0.62 + height(x, y) * 0.24 + cloud(x, y) * 0.22
    return blend(bright(base, k), [86, 78, 62], (grain(x, y) - 0.6) * 2.4)
  }, height, 4.5)
}

/** Slabs over a covered drain, seen along the drain: one every 0.75 m, with two lifting holes. */
export const slabs = () => {
  const { cloud, grain, speck } = getFields()
  const at = (y: number) => y % 128
  const hole = (x: number, y: number) => [128, 384].some((h) => Math.hypot((x - h) / 2.2, at(y) - 64) < 9)
  return surface(3, (x, y) => {
    if (at(y) < 4) return [52, 48, 42]
    if (hole(x, y)) return [44, 40, 36]
    const id = Math.floor(y / 128)
    return bright([184, 180, 168], 0.7 + ((id * 23) % 7) / 40 + cloud(x, y) * 0.26 + (grain(x, y) - 0.5) * 0.18)
  }, (x, y) => (at(y & (S - 1)) < 4 || hole(x & (S - 1), y & (S - 1)) ? 0 : 1) + speck(x, y) * 0.3, 1.8)
}

/** Ripples. The model moves this picture slowly to make the water flow. */
export const ripples = () => {
  const { cloud, grain } = getFields()
  return bumps((x, y) => cloud(x * 2, y * 2) + grain(x, y) * 0.35, 3.2, 7)
}

function picture(width: number, height: number, draw: (c: CanvasRenderingContext2D) => void): Texture {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d')!)
  const t = new CanvasTexture(canvas)
  t.colorSpace = SRGBColorSpace
  t.anisotropy = 8
  return t
}

/** A picture with holes. Its clear parts keep a leaf colour, otherwise leaves get dark edges from far away. */
function leafy(width: number, height: number, [r, g, b]: Rgb, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const c = canvas.getContext('2d', { willReadFrequently: true })!
  draw(c)
  const pixels = c.getImageData(0, 0, width, height).data
  const data = new Uint8Array(pixels.length)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [from, to] = [(y * width + x) * 4, ((height - 1 - y) * width + x) * 4]
      if (pixels[from + 3] < 40) data.set([r, g, b, pixels[from + 3]], to)
      else data.set(pixels.subarray(from, from + 4), to)
    }
  }
  const t = new DataTexture(data, width, height, RGBAFormat)
  t.colorSpace = SRGBColorSpace
  t.magFilter = LinearFilter
  t.minFilter = LinearMipmapLinearFilter
  t.generateMipmaps = true
  t.anisotropy = 4
  t.needsUpdate = true
  return t
}

/** One coconut leaf: thin leaflets on both sides of a stem. */
export const palmLeaf = () => leafy(256, 1024, [66, 96, 36], (c) => {
  for (let i = 0; i < 74; i++) {
    const y = 1010 - i * 13.4
    if (i < 7) continue // only the stem near the trunk
    const reach = 122 * Math.sin(Math.PI * (0.08 + (i / 74) * 0.88))
    for (const side of [-1, 1]) {
      const shade = 66 + ((i * 47 + side * 13) % 40)
      c.fillStyle = `rgb(${shade * 0.95}, ${shade * 1.42}, ${shade * 0.5})`
      c.beginPath()
      c.moveTo(128, y + 7)
      c.quadraticCurveTo(128 + side * reach * 0.55, y - 30, 128 + side * reach, y - 44)
      c.quadraticCurveTo(128 + side * reach * 0.5, y - 18, 128, y - 9)
      c.fill()
    }
  }
  c.fillStyle = 'rgb(150, 150, 82)'
  c.fillRect(125, 10, 6, 1014)
})

export const tuft = () => leafy(128, 128, [96, 114, 46], (c) => {
  for (let i = 0; i < 40; i++) {
    const x = 30 + ((i * 53) % 68)
    const lean = ((i * 37) % 60) - 30
    const top = 14 + ((i * 29) % 66)
    const shade = 92 + ((i * 31) % 60)
    c.strokeStyle = `rgb(${shade}, ${shade * 1.18}, ${shade * 0.45})`
    c.lineWidth = 2.6
    c.beginPath()
    c.moveTo(x, 128)
    c.quadraticCurveTo(x, (128 + top) / 2, x + lean * 1.1, top)
    c.stroke()
  }
})

/** Soft round light on the ground under a lamp. */
export const lightPool = () => picture(128, 128, (c) => {
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, 'rgba(255, 226, 170, 1)')
  g.addColorStop(0.4, 'rgba(255, 206, 130, 0.45)')
  g.addColorStop(1, 'rgba(255, 190, 110, 0)')
  c.fillStyle = g
  c.fillRect(0, 0, 128, 128)
})

/** Painted words. The size shrinks until every line fits. */
export const lettering = (lines: string[], width: number, height: number, ink: string, paper: string | null) => picture(width, height, (c) => {
  if (paper) {
    c.fillStyle = paper
    c.fillRect(0, 0, width, height)
  }
  c.fillStyle = ink
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  lines.forEach((text, i) => {
    let size = (height / lines.length) * (i === 0 ? 0.74 : 0.6)
    const font = () => { c.font = `800 ${size}px "Public Sans Variable", Arial, sans-serif` }
    font()
    while (c.measureText(text).width > width * 0.93 && size > 12) {
      size -= 2
      font()
    }
    c.fillText(text, width / 2, (height / lines.length) * (i + 0.53))
  })
})
