import { api } from '@/shared/api/client'
import { photoForm } from '@/shared/api/photo'
import type { Asset, AssetType, Condition, Inspection as BaseInspection, Overlap, Work, WorkKind } from '@/shared/types'
import * as mock from './mock'

/** An asset from the database, where some facts may not be recorded yet. */
export type PassportAsset = Omit<Asset, 'condition' | 'builtOn' | 'lastInspectedOn' | 'contractor' | 'cost'> & {
  condition: Condition | null
  builtOn: string | null
  lastInspectedOn: string | null
  contractor: string | null
  cost: number | null
}

/** `part` says which 200 m of a road it was, for example "200 m to 400 m". Empty for the whole asset. */
export type Inspection = BaseInspection & { part: string | null }

export type WorkStatus = 'proposed' | 'approved' | 'in_progress' | 'awaiting_check' | 'completed'

export type PassportWork = Omit<Work, 'status' | 'startedOn' | 'cost' | 'contractor' | 'scheme'> & {
  status: WorkStatus
  startedOn: string | null
  cost: number | null
  contractor: string | null
  scheme: string | null
  warrantyEndsOn: string | null
  decisionReason: string | null
  part: string | null
}

export interface Photo {
  id: string
  inspectionId: string | null
  workId: string | null
  stage: 'before' | 'during' | 'after' | null
  capturedOn: string
  /** Works for one hour. Empty when the file cannot be opened. */
  url: string | null
  trustScore: number | null
  trustReasons: string[]
  reviewStatus: 'pending' | 'accepted' | 'rejected'
}

export interface OldRecord {
  id: string
  title: string
  source: string
  date: string | null
  linked: boolean
}

export interface Passport {
  asset: PassportAsset
  inspections: Inspection[]
  works: PassportWork[]
  oldRecords: OldRecord[]
  photos: Photo[]
}

export interface NewRepair {
  title: string
  kind: WorkKind
  startedOn: string
  cost: number
  contractor: string
  /** Needed only when the duplicate check finds something. */
  reason: string
}

export interface CloseRepair {
  completedOn: string
  cost: number
  warrantyEndsOn: string | null
}

export interface RepairRequest {
  id: string
  assetId: string
  assetName: string
  assetType: AssetType
  description: string
  severity: Condition
  status: 'requested' | 'approved' | 'rejected'
  requestedOn: string
  requestedBy: string
  decidedOn: string | null
  decisionReason: string | null
  photos: Photo[]
}

export interface Approval {
  title: string
  kind: WorkKind
  startsOn: string
  cost: number
  contractor: string
  reason: string
}

export type Saved = { saved: boolean }
const notSaved = (): Saved => ({ saved: false })

export const getAssets = () => api.get<PassportAsset[]>('/asset-passport/assets', () => mock.assets)
export const getPassport = (id: string) => api.get<Passport>(`/asset-passport/assets/${id}`, () => mock.passport(id))
export const getAssetOverlaps = (assetId: string, kind: WorkKind, startsOn: string) =>
  api.get<Overlap[]>(`/asset-passport/assets/${assetId}/overlaps?${new URLSearchParams({ kind, startsOn })}`, () => mock.overlaps)
export const addRepair = (assetId: string, repair: NewRepair) => api.post<Saved>(`/asset-passport/assets/${assetId}/repairs`, repair, notSaved)
export const startRepair = (workId: string) => api.post<Saved>(`/asset-passport/repairs/${workId}/start`, {}, notSaved)
export const addWorkPhoto = async (workId: string, stage: 'before' | 'after', file: File) =>
  api.post<Saved>(`/asset-passport/repairs/${workId}/photos`, await photoForm(file, { stage }), notSaved)
export const closeRepair = (workId: string, closing: CloseRepair) => api.post<Saved>(`/asset-passport/repairs/${workId}/close`, closing, notSaved)
export const sendBack = (workId: string, reason: string) => api.post<Saved>(`/asset-passport/repairs/${workId}/send-back`, { reason }, notSaved)
export const linkOldRecord = (assetId: string, recordId: string, linked: boolean) =>
  api.post<Saved>(`/asset-passport/assets/${assetId}/old-records`, { recordId, linked }, notSaved)

export const getRequests = () => api.get<RepairRequest[]>('/asset-passport/requests', () => mock.requests)
export const getRequestOverlaps = (id: string, kind: WorkKind, startsOn: string) =>
  api.get<Overlap[]>(`/asset-passport/requests/${id}/overlaps?${new URLSearchParams({ kind, startsOn })}`, () => mock.overlaps)
export const approveRequest = (id: string, approval: Approval) => api.post<Saved>(`/asset-passport/requests/${id}/approve`, approval, notSaved)
export const rejectRequest = (id: string, reason: string) => api.post<Saved>(`/asset-passport/requests/${id}/reject`, { reason }, notSaved)
