import { assets } from '@/shared/data/assets'
import type { LngLat } from '@/shared/types'
import type { AssetModel } from './api'

/* Road shapes: © OpenStreetMap contributors (ODbL), read through OSRM. */
const lines: Record<string, LngLat[]> = {
  'KK-RJ-RD-01': [[77.364, 8.12929], [77.36489, 8.12932], [77.36472, 8.12974], [77.36462, 8.13015], [77.36475, 8.1309], [77.36466, 8.13205], [77.36519, 8.13222], [77.36604, 8.13267], [77.36691, 8.13346], [77.36727, 8.13408], [77.36766, 8.13446], [77.3681, 8.13483], [77.36856, 8.13515], [77.36906, 8.13548], [77.37135, 8.1367], [77.37164, 8.13686], [77.37455, 8.1384], [77.37551, 8.1389]],
  'KK-DH-RD-01': [[77.38908, 8.14491], [77.3896, 8.1453], [77.39019, 8.14577], [77.39078, 8.14615], [77.39193, 8.14684], [77.39211, 8.14701], [77.39287, 8.14768], [77.39311, 8.14786], [77.39375, 8.14823], [77.39423, 8.14852], [77.39517, 8.14908], [77.3961, 8.1496], [77.39653, 8.14971], [77.39641, 8.15005]],
  'KK-TH-RD-01': [[77.5014, 8.22684], [77.50165, 8.22717], [77.50221, 8.22795], [77.50278, 8.2286], [77.50331, 8.22918], [77.5041, 8.22991], [77.50465, 8.23034], [77.50514, 8.23077], [77.50603, 8.23153], [77.5067, 8.23194], [77.50739, 8.23226], [77.508, 8.23272], [77.50974, 8.23403]],
  'KK-VT-RD-01': [[77.46738, 8.10642], [77.46831, 8.10575], [77.46932, 8.10502], [77.47045, 8.10388], [77.47124, 8.10316], [77.47208, 8.10247], [77.47327, 8.1016], [77.47436, 8.10068], [77.47539, 8.09978], [77.47618, 8.09917], [77.47744, 8.09819], [77.47873, 8.09714], [77.48022, 8.09595]],
  'KK-VL-RD-01': [[77.3144, 8.16028], [77.31453, 8.16051], [77.31583, 8.16101], [77.31611, 8.16111], [77.31669, 8.16132], [77.3176, 8.16147], [77.31789, 8.16192], [77.31819, 8.16239], [77.31841, 8.16352], [77.31865, 8.16456], [77.31875, 8.16502], [77.31953, 8.16493], [77.32068, 8.16498]],
}

/** Invented directions: the way a drain runs, or how far a building is turned. */
const rotations: Record<string, number> = {
  'KK-RJ-BL-01': 25, 'KK-DH-BL-01': -20, 'KK-TH-BL-01': 40, 'KK-CH-BL-01': 10, 'KK-VL-BL-01': -15,
  'KK-DH-DR-01': 50, 'KK-TH-DR-01': 40, 'KK-CH-DR-01': 110, 'KK-VT-DR-01': 135, 'KK-VL-DR-01': 65,
}

/** An invented, slightly bent line of the recorded length through a drain's position. */
function drainLine([lng, lat]: LngLat, length: number, direction: number): LngLat[] {
  const a = (direction * Math.PI) / 180
  return [-0.5, -0.2, 0.1, 0.5].map((t, i) => {
    const [along, aside] = [t * length, [0, 5, -4, 3][i]]
    const [east, north] = [Math.sin(a) * along + Math.cos(a) * aside, Math.cos(a) * along - Math.sin(a) * aside]
    return [lng + east / (111_320 * Math.cos((lat * Math.PI) / 180)), lat + north / 111_320]
  })
}

export const models: AssetModel[] = assets.map((a) => {
  const rotation = rotations[a.id] ?? 0
  const line = a.type === 'drain' ? drainLine([a.lng, a.lat], parseFloat(a.specs.Length), rotation) : lines[a.id]
  return {
    assetId: a.id, name: a.name, panchayat: a.panchayat, type: a.type, condition: a.condition, lng: a.lng, lat: a.lat, rotation, specs: a.specs,
    geometry: line ? { type: 'LineString', coordinates: line } : { type: 'Point', coordinates: [a.lng, a.lat] },
  }
})
