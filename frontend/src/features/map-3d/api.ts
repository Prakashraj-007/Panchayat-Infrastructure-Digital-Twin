import type { Geometry } from 'geojson'
import { api } from '@/shared/api/client'
import type { AssetType, Condition } from '@/shared/types'
import * as mock from './mock'

export interface AssetModel {
  assetId: string
  name: string
  panchayat: string
  type: AssetType
  /** Empty until the first inspection. */
  condition: Condition | null
  lng: number
  lat: number
  /** A point, line or area. */
  geometry: Geometry
  /** Degrees clockwise from north. */
  rotation: number
  /** Recorded measurements, such as height and capacity. */
  specs: Record<string, string>
}

export const getModels = () => api.get<AssetModel[]>('/map-3d/models', () => mock.models)
