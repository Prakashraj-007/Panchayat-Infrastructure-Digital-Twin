import { api } from '@/shared/api/client'
import type { Asset, Inspection, Work } from '@/shared/types'
import * as mock from './mock'

export interface OldRecord {
  id: string
  title: string
  source: string
  date: string
  linked: boolean
}

export interface Passport {
  asset: Asset
  inspections: Inspection[]
  works: Work[]
  oldRecords: OldRecord[]
}

export interface NewRepair {
  title: string
  kind: Work['kind']
  startedOn: string
  cost: number
  contractor: string
}

type Saved = { saved: boolean }
const notSaved = (): Saved => ({ saved: false })

export const getAssets = () => api.get<Asset[]>('/asset-passport/assets', () => mock.assets)
export const getPassport = (id: string) => api.get<Passport>(`/asset-passport/assets/${id}`, () => mock.passport(id))
export const addRepair = (assetId: string, repair: NewRepair) => api.post<Saved>(`/asset-passport/assets/${assetId}/repairs`, repair, notSaved)
export const closeRepair = (workId: string) => api.post<Saved>(`/asset-passport/repairs/${workId}/close`, {}, notSaved)
export const linkOldRecord = (assetId: string, recordId: string) => api.post<Saved>(`/asset-passport/assets/${assetId}/old-records`, { recordId }, notSaved)
