import { api } from '@/shared/api/client'
import type { AssetType, Condition, Role } from '@/shared/types'
import * as mock from './mock'

export type ConditionCounts = Record<Condition, number>

export interface Alert {
  id: string
  title: string
  detail: string
  path: string
}

export interface AreaRow {
  name: string
  assets: number
  needRepair: number
  openWorks: number
}

export interface DashboardSummary {
  counts: { assets: number; needRepair: number; openWorks: number; warrantiesEnding: number }
  byType: { type: AssetType; counts: ConditionCounts }[]
  alerts: Alert[]
  /** Empty for roles that do not handle spending. */
  expenditure: { month: string; amount: number }[]
  /** Blocks for the district, panchayats for a block. Empty for other roles. */
  areas: AreaRow[]
}

export const getSummary = (role: Role) => api.get<DashboardSummary>(`/dashboard/summary?role=${role}`, () => mock.summary(role))
