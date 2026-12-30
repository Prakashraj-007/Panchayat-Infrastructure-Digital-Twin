import {
  AdditiveBlending, BackSide, BufferGeometry, Color, CustomBlending, DoubleSide, Mesh, MeshBasicMaterial, MeshStandardMaterial, OneFactor, Scene, ShaderMaterial,
  ShadowMaterial, SphereGeometry, Texture, Vector3, ZeroFactor, type Material, type MeshStandardMaterialParameters,
} from 'three'
import { conditionColor, notInspectedColor } from '@/shared/labels'
import type { Condition } from '@/shared/types'
import * as paint from './textures'

export type TimeOfDay = 'day' | 'evening' | 'night'

export const light: Record<TimeOfDay, {
  sun: string; strength: number; from: [number, number, number]; around: number
  top: string; horizon: string; ground: string; map: number; lamps: boolean; shadow: number; cloud: string
}> = {
  day: { sun: '#fff0d8', strength: 3.6, from: [-60, 95, 62], around: 0.72, top: '#3f7fc4', horizon: '#d5e4ea', ground: '#8f8468', map: 1, lamps: false, shadow: 0.42, cloud: '#ffffff' },
  evening: { sun: '#ffb777', strength: 3.3, from: [-105, 42, 34], around: 0.85, top: '#5674ad', horizon: '#ffc696', ground: '#7b6a58', map: 0.86, lamps: true, shadow: 0.42, cloud: '#ffd2b0' },
  night: { sun: '#a9c1ff', strength: 1.15, from: [-60, 90, 55], around: 1.25, top: '#0c1a3c', horizon: '#34486f', ground: '#1a2030', map: 0.42, lamps: true, shadow: 0.4, cloud: '#33456b' },
}

/** Drawn before the solid models, so that sunken water and drains are not covered. It still blends with the map. */
const first = { transparent: false, blending: CustomBlending, blendSrcAlpha: OneFactor, depthWrite: false } as const
/** Smooth leaf edges. The picture itself must stay solid, or the web page behind it shines through. */
const leafy = { alphaToCoverage: true, blending: CustomBlending, blendSrc: OneFactor, blendDst: ZeroFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor } as const

/** Ground that fades into the map lies behind everything else at the same height. */
const ground = { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 }

function ring(color: string) {
  const m = new MeshBasicMaterial({ color, vertexColors: true, toneMapped: false, ...ground, polygonOffsetFactor: 0, polygonOffsetUnits: -2 })
  m.userData.order = 5
  return m
}

/** Every material, made once and shared by all models. A texture is painted only when a model first needs it. */
export function createMaterials() {
  const all: Material[] = []
  const lazy = <T extends Material>(make: () => T) => {
    let made: T | undefined
    return () => {
      if (!made) all.push((made = make()))
      return made
    }
  }
  const standard = (options: () => MeshStandardMaterialParameters, order = 0) => lazy(() => {
    const m = new MeshStandardMaterial({ vertexColors: true, roughness: 0.9, ...options() })
    m.userData.order = order
    return m
  })
  const lit = { lamps: false }
  const glowing = (options: () => MeshStandardMaterialParameters, strength: number) => lazy(() => {
    const m = new MeshStandardMaterial({ vertexColors: true, ...options() })
    m.userData.glow = strength
    m.emissiveIntensity = lit.lamps ? strength : 0
    return m
  })

  const make = {
    concrete: standard(() => paint.concrete()),
    plaster: standard(() => ({ ...paint.plaster(), roughness: 0.82 })),
    stone: standard(() => paint.stone()),
    tiles: standard(() => ({ ...paint.roofTiles(), roughness: 0.85 })),
    asphalt: standard(() => ({ ...paint.asphalt(), roughness: 0.95 })),
    cementRoad: standard(() => paint.cementRoad()),
    pavers: standard(() => paint.pavers()),
    slabs: standard(() => paint.slabs()),
    metal: standard(() => ({ metalness: 0.55, roughness: 0.42 })),
    plain: standard(() => ({ roughness: 0.6 })),
    glass: glowing(() => ({ roughness: 0.08, metalness: 0.2, emissive: '#ffc873' }), 0.75),
    lamp: glowing(() => ({ roughness: 0.3, emissive: '#ffdf9e' }), 5),
    water: standard(() => ({ normalMap: paint.ripples(), roughness: 0.07, metalness: 0.15 })),
    bank: standard(() => ({ ...paint.grass(), roughness: 1 })),
    grass: standard(() => ({ ...paint.grass(), roughness: 1, ...ground }), 1),
    soil: standard(() => ({ ...paint.soil(), roughness: 1, ...ground }), 2),
    leaf: standard(() => ({ map: paint.palmLeaf(), alphaTest: 0.22, ...leafy, side: DoubleSide, roughness: 0.7 })),
    tuft: standard(() => ({ map: paint.tuft(), alphaTest: 0.3, ...leafy, roughness: 1 })),
    /** Hides what is below the ground around a sunken drain, without covering the map. */
    cover: lazy(() => {
      const m = new MeshBasicMaterial({ colorWrite: false, vertexColors: true, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 8 })
      m.userData.order = -1
      return m
    }),
    pool: lazy(() => {
      const m = new MeshBasicMaterial({ map: paint.lightPool(), vertexColors: true, transparent: true, depthWrite: false, blending: AdditiveBlending, opacity: 0.85, polygonOffset: true, polygonOffsetUnits: -4 })
      m.userData.order = 4
      m.userData.lampOnly = true
      m.visible = lit.lamps
      return m
    }),
    /** Open land around the models. The street map stays visible through it. */
    land: standard(() => ({ map: paint.land().map, roughness: 1, ...first, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 12 }), -3),
    shadow: lazy(() => {
      const m = new ShadowMaterial({ opacity: 0.4, ...first, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 4 })
      m.userData.order = -2
      return m
    }),
    sky: lazy(() => new ShaderMaterial({ ...first, ...skyShader, side: BackSide, uniforms: { top: { value: new Color() }, horizon: { value: new Color() }, sun: { value: new Color() }, from: { value: new Vector3() }, cloud: { value: new Color() }, stars: { value: 0 } } })),
  }
  const rings = {
    good: lazy(() => ring(conditionColor.good)), fair: lazy(() => ring(conditionColor.fair)), poor: lazy(() => ring(conditionColor.poor)),
    critical: lazy(() => ring(conditionColor.critical)), none: lazy(() => ring(notInspectedColor)),
  }

  return {
    ...make,
    ring: (condition: Condition | null) => rings[condition ?? 'none'](),
    setLamps(on: boolean) {
      lit.lamps = on
      for (const m of all) {
        if (m.userData.glow) (m as MeshStandardMaterial).emissiveIntensity = on ? m.userData.glow : 0
        if (m.userData.lampOnly) m.visible = on
      }
    },
    /** Moves the ripples. */
    flow(seconds: number) {
      make.water().normalMap!.offset.set(seconds * 0.012, seconds * 0.02)
    },
    dispose() {
      for (const m of all) {
        for (const value of Object.values(m)) if (value instanceof Texture) value.dispose()
        m.dispose()
      }
    },
  }
}
export type Materials = ReturnType<typeof createMaterials>

const skyShader = {
  vertexShader: `
    varying vec3 d;
    void main() {
      d = position;
      vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      gl_Position = vec4(p.xy, p.w * 0.9999, p.w);
    }`,
  fragmentShader: `
    varying vec3 d;
    uniform vec3 top, horizon, sun, from, cloud;
    uniform float stars;
    float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
    }
    void main() {
      vec3 n = normalize(d);
      // Just below the horizon a haze hides where the map ends.
      if (n.y < -0.11) discard;
      float haze = smoothstep(-0.11, -0.02, n.y);
      n.y = max(n.y, 0.0);
      vec3 c = mix(horizon, top, pow(n.y, 0.5));
      float near = max(dot(n, from), 0.0);
      c += sun * (0.35 * pow(near, 18.0) + 1.2 * smoothstep(0.9992, 0.9996, near));
      vec2 p = n.xz / (n.y + 0.12) * 1.3;
      float puff = noise(p) * 0.5 + noise(p * 2.1 + 7.0) * 0.27 + noise(p * 4.3 + 3.0) * 0.15 + noise(p * 8.7) * 0.08;
      c = mix(c, cloud * (0.82 + puff * 0.3), smoothstep(0.5, 0.78, puff) * smoothstep(0.0, 0.16, n.y) * 0.85);
      vec2 s = vec2(atan(n.x, n.z) * 90.0, n.y * 110.0);
      c += stars * step(0.97, hash(floor(s))) * smoothstep(0.32, 0.0, length(fract(s) - 0.5)) * smoothstep(0.03, 0.2, n.y);
      gl_FragColor = vec4(c, haze);
      #include <colorspace_fragment>
    }`,
}

/** The sky around the models. Glass, water and metal reflect it. */
export function skyScene(time: TimeOfDay) {
  const { top, horizon, ground: below, sun, from, strength } = light[time]
  const scene = new Scene()
  const geometry: BufferGeometry = new SphereGeometry(50, 32, 24)
  const material = new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    uniforms: {
      top: { value: new Color(top) }, horizon: { value: new Color(horizon) }, below: { value: new Color(below) },
      sun: { value: new Color(sun).multiplyScalar(strength) }, from: { value: new Vector3(...from).normalize() },
    },
    vertexShader: 'varying vec3 d; void main() { d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      varying vec3 d; uniform vec3 top, horizon, below, sun, from;
      void main() {
        vec3 n = normalize(d);
        vec3 c = n.y > 0.0 ? mix(horizon, top, pow(n.y, 0.55)) : mix(horizon * 0.8, below, min(1.0, -n.y * 5.0));
        c += sun * (0.25 * pow(max(dot(n, from), 0.0), 24.0));
        gl_FragColor = vec4(c, 1.0);
      }`,
  })
  scene.add(new Mesh(geometry, material))
  return { scene, dispose: () => { geometry.dispose(); material.dispose() } }
}
