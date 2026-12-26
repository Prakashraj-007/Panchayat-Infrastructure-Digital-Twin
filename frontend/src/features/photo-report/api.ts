import { api } from '@/shared/api/client'
import type { Condition } from '@/shared/types'
import * as mock from './mock'

export interface DraftReport {
  id: string
  assetId: string
  road: string
  takenOn: string
  defect: string
  severity: Condition
  position: string
  description: string
  status: 'draft' | 'confirmed'
}

export const getReports = () => api.get<DraftReport[]>('/photo-report/reports', () => mock.reports)
export const getReport = (id: string) => api.get<DraftReport>(`/photo-report/reports/${id}`, () => mock.report(id))
/** Later: upload the photo, run YOLO, and return the new draft. */
export const createDraft = () => api.post<DraftReport>('/photo-report/drafts', {}, () => mock.reports[0])
export const confirmReport = (report: DraftReport) => api.post<{ saved: boolean }>(`/photo-report/reports/${report.id}/confirm`, report, () => ({ saved: false }))
