import { api } from '@/shared/api/client'
import type { Geometry } from 'geojson'
import type { Asset, AssetType, Condition, LngLat } from '@/shared/types'
import * as mock from './mock'
import { straightPath } from './straightPath'

export interface MapAsset extends Pick<Asset, 'id' | 'name' | 'type' | 'block' | 'panchayat' | 'lng' | 'lat'> {
  /** Empty until the first inspection. */
  condition: Condition | null
  /** A point, line or area. */
  geometry: Geometry
  lastInspectedOn: string | null
  /** False until an officer approves an asset added by field staff. */
  verified: boolean
}

export interface ImportResult {
  /** `row` is the number a spreadsheet shows. A good row has no problems. */
  rows: { row: number; name: string; problems: string[] }[]
  /** 0 while only checking. */
  saved: number
}

export interface Panchayat {
  id: string
  name: string
  block: string
}

/** There is no condition here: the first inspection sets it. */
export interface NewAsset {
  name: string
  type: AssetType
  panchayatId: string
  /** One point, or the corners of a road, drain or pond in order. */
  points: LngLat[]
  /** Roads only: positions in `points` where a new asset starts. Empty saves one asset. */
  cutAt: number[]
  /** Empty means no routine inspections. */
  inspectionEveryDays: number | null
  /** Only the sizes that were filled in, such as `height_m`. */
  sizes: Record<string, number>
}

export interface NewAssetSaved {
  saved: boolean
  /** The first one, when a road was saved as several assets. */
  id: string
  ids: string[]
  /** How many 200 m segments were made. */
  segments: number
  verified: boolean
}

/** A place where the road can be separated into two assets. */
export interface Junction {
  /** Position in the line. */
  index: number
  /** Metres from the start of the road. */
  atM: number
  /** How many roads meet here. 4 is a crossroads. */
  ways: number
}

export interface RoadPath {
  line: LngLat[]
  lengthM: number
  junctions: Junction[]
}

export const getAssets = () => api.get<MapAsset[]>('/asset-map/assets', () => mock.assets)
export const getPanchayats = () => api.get<Panchayat[]>('/asset-map/panchayats', () => mock.panchayats)
export const addAsset = (asset: NewAsset) =>
  api.post<NewAssetSaved>('/asset-map/assets', asset, () => ({ saved: false, id: '', ids: [], segments: 0, verified: false }))
/** The real shape of the road through the marked points. Sample data has straight lines only. */
export const getRoadPath = (points: LngLat[]) => api.post<RoadPath>('/asset-map/road-path', { points }, () => straightPath(points))
export const approveAsset = (id: string) =>
  api.post<{ saved: boolean }>(`/asset-map/assets/${encodeURIComponent(id)}/verify`, {}, () => ({ saved: false }))

export const usesSampleData = import.meta.env.VITE_USE_MOCK !== 'false'

/** Checks the file. With `save`, the good rows are saved as well. */
export function importAssets(file: File, save: boolean) {
  const form = new FormData()
  form.set('file', file)
  form.set('save', String(save))
  return api.post<ImportResult>('/asset-map/import', form, () => mock.importResult)
}
