import { api } from '@/shared/api/client'
import type { AssetType, Condition, LngLat } from '@/shared/types'
import * as mock from './mock'

export const usingMock = import.meta.env.VITE_USE_MOCK !== 'false'

export interface FieldAsset {
  id: string
  name: string
  type: AssetType
  /** Empty until the asset is inspected. */
  condition: Condition | null
}

export interface NearbyAsset {
  asset: FieldAsset
  distanceM: number
}

export type TaskKind = 'routine' | 'warranty' | 'rain'
export type RainOutcome = 'flooded' | 'blocked' | 'damaged' | 'fine'

export interface FieldTask {
  id: string
  assetId: string
  assetName: string
  assetType: AssetType
  kind: TaskKind
  reason: string
  checklist: string[]
  dueOn: string | null
}

/** One 200 m segment of a split road. */
export interface RoadPart {
  id: string
  name: string
  condition: Condition | null
  line: LngLat[]
}

export interface UpdateForm {
  asset: FieldAsset
  checklist: string[]
  parts: RoadPart[]
  /** Open tasks of the asset and its parts. */
  tasks: FieldTask[]
}

/** The phone makes the ids, so something sent twice is saved once. */
export interface FieldUpdate {
  id: string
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
export const getTasks = () => api.get<FieldTask[]>('/field-update/tasks', () => mock.tasks)
export const getUpdateForm = (id: string) =>
  api.get<UpdateForm>(`/field-update/forms/${encodeURIComponent(id)}`, () => mock.updateForm(id))
export const getUpdateForms = (ids: string[]) =>
  api.get<UpdateForm[]>(`/field-update/forms?${new URLSearchParams(ids.map((id) => ['ids', id]))}`, () => ids.map(mock.updateForm))
export const sendUpdate = (update: FieldUpdate) =>
  api.post<SavedUpdate>('/field-update/updates', update, () => ({ saved: false, inspectionId: null }))
export const addInspectionPhoto = (inspectionId: string, form: FormData) =>
  api.post<Saved>(`/field-update/inspections/${inspectionId}/photos`, form, () => ({ saved: false }))
export const finishTask = (taskId: string, inspectionId: string, outcome: RainOutcome | null) =>
  api.post<Saved>(`/field-update/tasks/${taskId}/finish`, { inspectionId, outcome }, () => ({ saved: false }))
export const sendRepairRequest = (request: NewRepairRequest) =>
  api.post<Saved>('/field-update/repair-requests', request, () => ({ saved: false }))
