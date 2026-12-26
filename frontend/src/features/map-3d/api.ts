import { api } from '@/shared/api/client'
import type { AssetType, Condition } from '@/shared/types'
import * as mock from './mock'

export type ModelType = Extract<AssetType, 'tank' | 'building' | 'pond' | 'streetlight'>

export interface AssetModel {
  assetId: string
  name: string
  panchayat: string
  type: ModelType
  condition: Condition
  lng: number
  lat: number
  /** Degrees clockwise from north. */
  rotation: number
}

export const getModels = () => api.get<AssetModel[]>('/map-3d/models', () => mock.models)
