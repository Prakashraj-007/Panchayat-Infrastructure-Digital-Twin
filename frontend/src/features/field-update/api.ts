import { api } from '@/shared/api/client'
import type { Asset, Condition } from '@/shared/types'
import * as mock from './mock'

export interface NearbyAsset {
  asset: Asset
  distanceM: number
}

export interface UpdateForm {
  asset: Asset
  checklist: string[]
}

export interface FieldUpdate {
  assetId: string
  condition: Condition
  notes: string
}

export const getNearby = () => api.get<NearbyAsset[]>('/field-update/nearby', () => mock.nearby)
export const getUpdateForm = (id: string) => api.get<UpdateForm>(`/field-update/forms/${id}`, () => mock.updateForm(id))
export const sendUpdate = (update: FieldUpdate) => api.post<{ saved: boolean }>('/field-update/updates', update, () => ({ saved: false }))
