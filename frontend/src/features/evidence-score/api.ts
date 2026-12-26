import { api } from '@/shared/api/client'
import * as mock from './mock'

export interface ScoreReason {
  label: string
  detail: string
  points: number
  maxPoints: number
}

export interface EvidenceItem {
  id: string
  assetId: string
  assetName: string
  work: string
  submittedOn: string
  /** 0 to 100: how complete the proof is, not how good the work is. */
  score: number
  reasons: ScoreReason[]
}

export type Decision = 'accept' | 'reject'

export const getQueue = () => api.get<EvidenceItem[]>('/evidence-score/queue', () => mock.queue)
export const getEvidence = (id: string) => api.get<EvidenceItem>(`/evidence-score/items/${id}`, () => mock.item(id))
export const sendDecision = (id: string, decision: Decision, reason: string) =>
  api.post<{ saved: boolean }>(`/evidence-score/items/${id}/review`, { decision, reason }, () => ({ saved: false }))
