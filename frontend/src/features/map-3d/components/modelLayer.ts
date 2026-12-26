import type { CustomLayerInterface, Map as MapLibreMap, PointLike } from 'maplibre-gl'
import { AmbientLight, Camera, DirectionalLight, Group, Matrix4, Mesh, Raycaster, Scene, Vector3, WebGLRenderer, type Material } from 'three'
import type { AssetModel } from '../api'
import { buildModel } from './models'

const EARTH = 2 * Math.PI * 6371008.8

/** Web Mercator position in the 0 to 1 range MapLibre uses. */
function mercator(lng: number, lat: number) {
  const rad = (lat * Math.PI) / 180
  return { x: (lng + 180) / 360, y: (1 - Math.log(Math.tan(Math.PI / 4 + rad / 2)) / Math.PI) / 2 }
}

/** Draws Three.js models inside the MapLibre scene and finds the model under a point. */
export function createModelLayer(models: AssetModel[], start: { lng: number; lat: number }) {
  const origin = mercator(start.lng, start.lat)
  const metre = 1 / (EARTH * Math.cos((start.lat * Math.PI) / 180))
  const toMap = new Matrix4()
    .makeTranslation(origin.x, origin.y, 0)
    .scale(new Vector3(metre, -metre, metre))
    .multiply(new Matrix4().makeRotationX(Math.PI / 2))

  const scene = new Scene()
  const camera = new Camera()
  const groups = new Group()
  const raycaster = new Raycaster()
  scene.add(new AmbientLight('#ffffff', 1.9), groups)
  const sun = new DirectionalLight('#ffffff', 2)
  sun.position.set(-60, 120, 80)
  scene.add(sun)

  for (const model of models) {
    const at = mercator(model.lng, model.lat)
    const group = buildModel(model)
    group.position.set((at.x - origin.x) / metre, 0, (at.y - origin.y) / metre)
    groups.add(group)
  }

  let map: MapLibreMap | undefined
  let renderer: WebGLRenderer | undefined

  const layer: CustomLayerInterface = {
    id: 'asset-models',
    type: 'custom',
    renderingMode: '3d',
    onAdd(m, gl) {
      map = m
      renderer = new WebGLRenderer({ canvas: m.getCanvas(), context: gl, antialias: true })
      renderer.autoClear = false
    },
    render(_gl, { defaultProjectionData }) {
      if (!map || !renderer) return
      // Models keep their size on screen when zoomed out, so they stay visible.
      const enlarge = Math.min(24, Math.max(1, 2 ** (17 - map.getZoom())))
      for (const g of groups.children) g.scale.setScalar(enlarge * g.userData.boost)
      camera.projectionMatrix.fromArray(defaultProjectionData.mainMatrix as unknown as number[]).multiply(toMap)
      renderer.resetState()
      renderer.render(scene, camera)
    },
    onRemove() {
      groups.traverse((o) => {
        if (!(o instanceof Mesh)) return
        o.geometry.dispose()
        ;(o.material as Material).dispose()
      })
      renderer?.dispose()
    },
  }

  /** Asset ID of the model at a screen point, if there is one. */
  function pick(point: PointLike): string | undefined {
    if (!map) return
    const { x, y } = point as { x: number; y: number }
    const { clientWidth, clientHeight } = map.getCanvas()
    const inverse = camera.projectionMatrix.clone().invert()
    const at = (depth: number) => new Vector3((x / clientWidth) * 2 - 1, 1 - (y / clientHeight) * 2, depth).applyMatrix4(inverse)
    const near = at(-1)
    raycaster.set(near, at(1).sub(near).normalize())
    const hit = raycaster.intersectObjects(groups.children, true)[0]
    return hit?.object.parent?.userData.assetId
  }

  return { layer, pick }
}
