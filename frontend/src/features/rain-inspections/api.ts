import { api } from '@/shared/api/client'
import type { Asset } from '@/shared/types'
import * as mock from './mock'

export interface RainInspection {
  asset: Asset
  reason: string
  checklist: string[]
}

export interface RainPlan {
  rainfallMm: number
  hours: number
  inspections: RainInspection[]
}

/** Later: the backend builds this from the Open-Meteo forecast. */
export const getRainPlan = () => api.get<RainPlan>('/rain-inspections/simulation', () => mock.plan)
export const finishInspection = (assetId: string) => api.post<{ saved: boolean }>('/rain-inspections/inspections', { assetId }, () => ({ saved: false }))
