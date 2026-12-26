import { api } from '@/shared/api/client'
import type { Condition } from '@/shared/types'
import * as mock from './mock'

export interface Warranty {
  assetId: string
  assetName: string
  panchayat: string
  contractor: string
  condition: Condition
  endsOn: string
  inspectBy: string
}

export interface NoticeDraft {
  assetId: string
  assetName: string
  subject: string
  body: string
}

export const getWarranties = () => api.get<Warranty[]>('/warranty-watch/warranties', () => mock.warranties)
export const getNotice = (assetId: string) => api.get<NoticeDraft>(`/warranty-watch/warranties/${assetId}/notice`, () => mock.notice(assetId))
export const scheduleInspection = (assetId: string) => api.post<{ saved: boolean }>(`/warranty-watch/warranties/${assetId}/inspections`, {}, () => ({ saved: false }))
