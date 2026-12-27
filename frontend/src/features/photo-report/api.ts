import { api } from '@/shared/api/client'
import { photoForm } from '@/shared/api/photo'
import type { Condition } from '@/shared/types'
import * as mock from './mock'

export type DefectKind = 'D00' | 'D10' | 'D20' | 'D40'

/** Centre x, centre y, width and height, each from 0 to 1. */
export type Box = [number, number, number, number]

export interface Defect {
  kind: DefectKind
  /** Empty when staff added it. */
  confidence: number | null
  /** Empty when staff added it without marking the photo. */
  box: Box | null
}

export interface Road {
  id: string
  name: string
}

export interface Report {
  id: string
  assetId: string
  road: string
  takenOn: string
  photoUrl: string | null
  /** What the AI found. Staff changes go in `defects`. */
  found: Defect[]
  suggested: Condition | null
  defects: Defect[]
  condition: Condition | null
  notes: string
  status: 'draft' | 'confirmed'
}

export interface Confirmation {
  defects: Defect[]
  condition: Condition
  notes: string
}

export const usesSampleData = import.meta.env.VITE_USE_MOCK !== 'false'

export const getRoads = () => api.get<Road[]>('/photo-report/roads', () => mock.roads)
export const getReports = () => api.get<Report[]>('/photo-report/reports', () => mock.reports)
export const getReport = (id: string) => api.get<Report>(`/photo-report/reports/${encodeURIComponent(id)}`, () => mock.report(id))
export const createDraft = async (roadId: string, file: File) =>
  api.post<{ id: string }>('/photo-report/drafts', await photoForm(file, { roadId }), () => ({ id: mock.reports[0].id }))
export const confirmReport = (id: string, checked: Confirmation) =>
  api.post<{ saved: boolean }>(`/photo-report/reports/${encodeURIComponent(id)}/confirm`, checked, () => ({ saved: false }))
