import { api } from '@/shared/api/client'
import type { Asset, AssetType, Condition } from '@/shared/types'
import * as mock from './mock'

export interface NewAsset {
  name: string
  type: AssetType
  condition: Condition
  panchayat: string
  lng: number
  lat: number
}

export const getAssets = () => api.get<Asset[]>('/asset-map/assets', () => mock.assets)
export const addAsset = (asset: NewAsset) => api.post<{ saved: boolean }>('/asset-map/assets', asset, () => ({ saved: false }))
