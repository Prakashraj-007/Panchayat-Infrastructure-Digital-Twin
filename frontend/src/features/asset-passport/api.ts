import { api } from '@/shared/api/client'
import type { Asset, Condition, Inspection, Work } from '@/shared/types'
import * as mock from './mock'

/** An asset from the database, where some facts may not be recorded yet. */
export type PassportAsset = Omit<Asset, 'condition' | 'builtOn' | 'lastInspectedOn' | 'contractor' | 'cost'> & {
  condition: Condition | null
  builtOn: string | null
  lastInspectedOn: string | null
  contractor: string | null
  cost: number | null
}

export type PassportWork = Omit<Work, 'startedOn' | 'cost' | 'contractor' | 'scheme'> & {
  startedOn: string | null
  cost: number | null
  contractor: string | null
  scheme: string | null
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

export const getAssets = () => api.get<PassportAsset[]>('/asset-passport/assets', () => mock.assets)
export const getPassport = (id: string) => api.get<Passport>(`/asset-passport/assets/${id}`, () => mock.passport(id))
export const addRepair = (assetId: string, repair: NewRepair) => api.post<Saved>(`/asset-passport/assets/${assetId}/repairs`, repair, notSaved)
export const closeRepair = (workId: string) => api.post<Saved>(`/asset-passport/repairs/${workId}/close`, {}, notSaved)
export const linkOldRecord = (assetId: string, recordId: string) => api.post<Saved>(`/asset-passport/assets/${assetId}/old-records`, { recordId }, notSaved)
