import { api } from '@/shared/api/client'
import type { Asset, AssetType, Condition } from '@/shared/types'
import * as mock from './mock'

export const usingMock = import.meta.env.VITE_USE_MOCK !== 'false'

export interface NearbyAssetSummary {
  id: string
  name: string
  type: AssetType
  condition: Condition | null
}

export interface NearbyAsset {
  asset: NearbyAssetSummary
  distanceM: number
}

export interface UpdateForm {
  asset: Asset
  checklist: string[]
}

export interface FieldUpdate {
  assetId: string
  condition: Condition
  checklist: Record<string, boolean>
  notes: string
  capturedAt: string
}

export const getNearby = (lat: number, lng: number, limit = 20) => {
  const query = new URLSearchParams({ lat: String(lat), lng: String(lng), limit: String(limit) })
  return api.get<NearbyAsset[]>(`/field-update/nearby?${query}`, () => mock.nearby)
}
export const getUpdateForm = (id: string) => api.get<UpdateForm>(`/field-update/forms/${id}`, () => mock.updateForm(id))
export const sendUpdate = (update: FieldUpdate) => api.post<{ saved: boolean }>('/field-update/updates', update, () => ({ saved: false }))
