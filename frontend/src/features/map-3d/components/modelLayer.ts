import type { CustomLayerInterface, Map as MapLibreMap } from 'maplibre-gl'
import {
  ACESFilmicToneMapping, Camera, DirectionalLight, Group, Matrix4, Mesh, PCFShadowMap, PlaneGeometry, PMREMGenerator, Raycaster,
  Scene, SphereGeometry, Vector3, Vector4, WebGLRenderer, type WebGLRenderTarget,
} from 'three'
import type { LngLat } from '@/shared/types'
import type { AssetModel } from '../api'
import { mercator, metreAt, patch, toMetres, type P2 } from './geometry'
import { createMaterials, light, skyScene, type TimeOfDay } from './materials'
import { buildModel, disposeModel, outlineOf } from './models'
import { createNature } from './nature'
import { LAND } from './textures'

/** Below this zoom the page shows the usual map pins, because real-size models are too small to see. */
export const MODEL_ZOOM = 16.8
const NEAR = 650 // metres from the middle of the view in which models are kept
const REACH = 420 // metres of land drawn around the middle of the view
const MOST = 32 // models kept at the same time

function distanceTo(line: P2[], [x, z]: P2) {
  let best = Infinity
  line.forEach(([ax, az], i) => {
    const [bx, bz] = line[i + 1] ?? [ax, az]
    const size = (bx - ax) ** 2 + (bz - az) ** 2
    const t = size ? Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / size)) : 0
    best = Math.min(best, Math.hypot(ax + (bx - ax) * t - x, az + (bz - az) * t - z))
  })
  return best
}

/** Draws Three.js models, in their real size, inside the MapLibre scene. */
export function createModelLayer(models: AssetModel[], start: LngLat) {
  const phone = window.matchMedia('(pointer: coarse)').matches
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const origin = mercator(start)
  const metre = metreAt(start[1])
  const toMap = new Matrix4().makeTranslation(origin.x, origin.y, 0).scale(new Vector3(metre, -metre, metre)).multiply(new Matrix4().makeRotationX(Math.PI / 2))

  const materials = createMaterials()
  const nature = createNature(materials)
  const scene = new Scene()
  const camera = new Camera()
  const groups = new Group()
  const sun = new DirectionalLight()
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(phone ? 1536 : 3072)
  sun.shadow.bias = -0.0004
  sun.shadow.normalBias = 0.05
  // Shows shadows on the flat map itself.
  const floor = new Mesh(new PlaneGeometry(400, 400).rotateX(-Math.PI / 2), materials.shadow())
  floor.position.y = 0.01
  floor.receiveShadow = true
  floor.renderOrder = -2
  const dome = new Mesh(new SphereGeometry(100, 32, 16), materials.sky())
  dome.renderOrder = -4
  dome.frustumCulled = false
  const land = new Mesh(patch(REACH, REACH, 0, () => 0, '#ffffff', 0.35), materials.land())
  land.renderOrder = -3
  materials.land().opacity = 0.72
  land.receiveShadow = false
  scene.add(groups, sun, sun.target, floor, land, dome)

  const places = models.map((model) => {
    const at = toMetres(start, [model.lng, model.lat])
    const line = outlineOf(model, start)
    return { model, at, line: line.length ? line : [at] }
  })
  const built = new Map<string, Group>()
  let waiting: typeof places = []

  let map: MapLibreMap | undefined
  let renderer: WebGLRenderer | undefined
  let sky: WebGLRenderTarget | undefined
  let time: TimeOfDay = 'day'
  let newLight = true
  let newShadow = true
  let timer: ReturnType<typeof setTimeout> | undefined
  const focus: [number, number] = [Infinity, Infinity]

  /** Decides which models are near the view. They are then built one per frame, so the map does not stop. */
  function choose() {
    if (!map) return
    const close = map.getZoom() >= MODEL_ZOOM
    if (close !== groups.visible) {
      groups.visible = floor.visible = land.visible = close
      blendMap()
    }
    if (!groups.visible) return
    const { lng, lat } = map.getCenter()
    const middle = toMetres(start, [lng, lat])
    const near = places
      .map((p) => ({ p, d: distanceTo(p.line, middle) }))
      .filter(({ d }) => d < NEAR)
      .sort((a, b) => a.d - b.d)
      .slice(0, MOST)
      .map(({ p }) => p)
    const keep = new Set(near.map((p) => p.model.assetId))
    for (const [id, group] of built) {
      if (keep.has(id)) continue
      groups.remove(group)
      disposeModel(group)
      built.delete(id)
      newShadow = true
    }
    waiting = near.filter((p) => !built.has(p.model.assetId))
    // The shadow picture covers the middle of the view, and moves along in steps.
    const next = middle.map((v) => Math.round(v / 15) * 15)
    if (next[0] !== focus[0] || next[1] !== focus[1]) {
      focus[0] = next[0]
      focus[1] = next[1]
      newShadow = true
    }
  }

  /** Up close, the pale street map is mixed with a grass colour, so the models stand on land and not on paper. */
  function blendMap() {
    if (map?.getLayer('osm')) map.setPaintProperty('osm', 'raster-opacity', groups.visible ? 0.62 : 1)
  }

  function buildNext() {
    const next = waiting.shift()
    if (!next) return
    const group = buildModel(next.model, materials, nature)
    group.position.set(next.at[0], 0, next.at[1])
    groups.add(group)
    built.set(next.model.assetId, group)
    newShadow = true
  }

  function applyLight() {
    if (!renderer) return
    const now = light[time]
    const { scene: around, dispose } = skyScene(time)
    const maker = new PMREMGenerator(renderer)
    sky?.dispose()
    sky = maker.fromScene(around, 0, 0.1, 100)
    maker.dispose()
    dispose()
    scene.environment = sky.texture
    scene.environmentIntensity = now.around
    sun.color.set(now.sun)
    sun.intensity = now.strength
    materials.setLamps(now.lamps)
    const { top, horizon, sun: glow, from, cloud, stars } = materials.sky().uniforms
    top.value.set(now.top)
    horizon.value.set(now.horizon)
    glow.value.set(now.sun)
    from.value.set(...now.from).normalize()
    cloud.value.set(now.cloud)
    stars.value = time === 'night' ? 1 : 0
    materials.shadow().opacity = now.shadow
    newShadow = true
  }

  function placeSun() {
    const [x, y, z] = light[time].from
    sun.target.position.set(focus[0], 0, focus[1])
    sun.position.set(focus[0] + x * 2, y * 2, focus[1] + z * 2)
    const c = sun.shadow.camera
    const zoom = map?.getZoom() ?? 18
    const half = zoom > 18.6 ? 55 : 105
    Object.assign(c, { left: -half, right: half, top: half, bottom: -half, near: 10, far: 520 })
    c.updateProjectionMatrix()
    floor.position.set(focus[0], 0.01, focus[1])
    floor.scale.setScalar(half / 100)
    // The land moves with the view, but its picture must stay in place.
    land.position.set(focus[0], 0, focus[1])
    materials.land().map!.offset.set((focus[0] / LAND) % 1, (focus[1] / LAND) % 1)
  }

  // If turning the map is slow on this device, give up some sharpness first and shadows next.
  let last = 0
  let slow = 0
  let level = 0
  function watchSpeed(now: number) {
    const gap = now - last
    last = now
    if (!map?.isMoving() || gap > 400 || waiting.length) return
    slow = Math.max(0, slow + (gap > 45 ? 1 : -1))
    if (slow < 25 || level > 1) return
    slow = 0
    level += 1
    if (level === 1) setTimeout(() => map?.setPixelRatio(1))
    else sun.castShadow = false
  }

  const layer: CustomLayerInterface = {
    id: 'asset-models',
    type: 'custom',
    renderingMode: '3d',
    onAdd(m, gl) {
      map = m
      m.setPixelRatio(Math.min(window.devicePixelRatio, phone ? 1.6 : 2))
      renderer = new WebGLRenderer({ canvas: m.getCanvas(), context: gl, antialias: true })
      renderer.autoClear = false
      renderer.toneMapping = ACESFilmicToneMapping
      renderer.toneMappingExposure = 1
      renderer.shadowMap.enabled = true
      renderer.shadowMap.type = PCFShadowMap
      renderer.shadowMap.autoUpdate = false
      m.on('move', choose)
      choose()
    },
    render(_gl, { defaultProjectionData }) {
      if (!map || !renderer) return
      watchSpeed(performance.now())
      renderer.resetState()
      if (newLight) {
        newLight = false
        applyLight()
        renderer.resetState()
      }
      if (groups.visible) buildNext()
      if (newShadow) {
        newShadow = false
        placeSun()
        renderer.shadowMap.needsUpdate = true
      }

      // MapLibre gives one matrix for everything. Shine and reflections also need to know where the eye is.
      const all = new Matrix4().fromArray(defaultProjectionData.mainMatrix as unknown as number[]).multiply(toMap)
      const eye = new Vector4(0, 0, 1, 0).applyMatrix4(all.clone().invert())
      camera.position.set(eye.x / eye.w, eye.y / eye.w, eye.z / eye.w)
      dome.position.copy(camera.position)
      camera.projectionMatrix.copy(all).multiply(new Matrix4().makeTranslation(camera.position))
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()

      if (!still) materials.flow(performance.now() / 1000)
      const { width, height } = map.getCanvas()
      renderer.setViewport(0, 0, width, height)
      renderer.render(scene, camera)

      if (waiting.length) map.triggerRepaint()
      else if (groups.visible && !still && !timer && level < 2 && [...built.keys()].some((id) => wet.has(id))) {
        // Water moves about 20 times a second. A hidden page stops by itself.
        timer = setTimeout(() => {
          timer = undefined
          requestAnimationFrame(() => map?.triggerRepaint())
        }, 50)
      }
    },
    onRemove() {
      clearTimeout(timer)
      map?.off('move', choose)
      built.forEach(disposeModel)
      nature.dispose()
      materials.dispose()
      floor.geometry.dispose()
      land.geometry.dispose()
      dome.geometry.dispose()
      sky?.dispose()
      sun.dispose()
      renderer?.dispose()
      map = undefined
    },
  }
  const wet = new Set(models.filter((m) => m.type === 'pond' || m.type === 'drain').map((m) => m.assetId))

  const raycaster = new Raycaster()
  /** Asset ID of the model at a screen point, if there is one. */
  function pick({ x, y }: { x: number; y: number }): string | undefined {
    if (!map || !groups.visible) return
    const { clientWidth, clientHeight } = map.getCanvas()
    const inverse = camera.projectionMatrixInverse
    const at = (depth: number) => new Vector3((x / clientWidth) * 2 - 1, 1 - (y / clientHeight) * 2, depth).applyMatrix4(inverse).add(camera.position)
    const near = at(-1)
    raycaster.set(near, at(1).sub(near).normalize())
    return raycaster.intersectObjects([...built.values()].map((g) => g.userData.tap as Mesh), false)[0]?.object.userData.assetId
  }

  function setTime(next: TimeOfDay) {
    time = next
    newLight = true
    if (!map) return
    const now = light[next]
    if (map.getLayer('osm')) map.setPaintProperty('osm', 'raster-brightness-max', now.map)
    if (map.getLayer('ground')) map.setPaintProperty('ground', 'background-color', { day: '#8c9d63', evening: '#7d7a50', night: '#26332c' }[next])
    blendMap()
    map.setSky({ 'sky-color': now.top, 'horizon-color': now.horizon, 'fog-color': now.horizon, 'sky-horizon-blend': 0.7, 'horizon-fog-blend': 0.6, 'fog-ground-blend': 0.85, 'atmosphere-blend': 0 })
    map.triggerRepaint()
  }

  return { layer, pick, setTime }
}
