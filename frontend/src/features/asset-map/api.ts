import { api } from '@/shared/api/client'
import type { Geometry } from 'geojson'
import type { Asset, AssetType, Condition, LngLat } from '@/shared/types'
import * as mock from './mock'

export interface MapAsset extends Pick<Asset, 'id' | 'name' | 'type' | 'block' | 'panchayat' | 'lng' | 'lat'> {
  /** Empty until the first inspection. */
  condition: Condition | null
  /** A point, line or area. */
  geometry: Geometry
  lastInspectedOn: string | null
  /** False until an officer approves an asset added by field staff. */
  verified: boolean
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
  /** Empty means no routine inspections. */
  inspectionEveryDays: number | null
}

export interface NewAssetSaved {
  saved: boolean
  id: string
  verified: boolean
}

export const getAssets = () => api.get<MapAsset[]>('/asset-map/assets', () => mock.assets)
export const getPanchayats = () => api.get<Panchayat[]>('/asset-map/panchayats', () => mock.panchayats)
export const addAsset = (asset: NewAsset) =>
  api.post<NewAssetSaved>('/asset-map/assets', asset, () => ({ saved: false, id: '', verified: false }))
export const approveAsset = (id: string) =>
  api.post<{ saved: boolean }>(`/asset-map/assets/${encodeURIComponent(id)}/verify`, {}, () => ({ saved: false }))
