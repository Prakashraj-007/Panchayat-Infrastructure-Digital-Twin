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

export interface Saved {
  saved: boolean
}

export interface SavedUpdate extends Saved {
  inspectionId: string | null
}

export interface NewRepairRequest {
  id: string
  inspectionId: string
  severity: Condition
  description: string
}

export const getNearby = (lat: number, lng: number, limit = 20) => {
  const query = new URLSearchParams({ lat: String(lat), lng: String(lng), limit: String(limit) })
  return api.get<NearbyAsset[]>(`/field-update/nearby?${query}`, () => mock.nearby)
}
export const getUpdateForm = (id: string) => api.get<UpdateForm>(`/field-update/forms/${id}`, () => mock.updateForm(id))
export const sendUpdate = (update: FieldUpdate) =>
  api.post<SavedUpdate>('/field-update/updates', update, () => ({ saved: false, inspectionId: null }))
export const addInspectionPhoto = (inspectionId: string, form: FormData) =>
  api.post<Saved>(`/field-update/inspections/${inspectionId}/photos`, form, () => ({ saved: false }))
export const sendRepairRequest = (request: NewRepairRequest) =>
  api.post<Saved>('/field-update/repair-requests', request, () => ({ saved: false }))
