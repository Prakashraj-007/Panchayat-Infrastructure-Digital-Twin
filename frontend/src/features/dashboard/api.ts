import { api } from '@/shared/api/client'
import type { AssetType, Condition, Role } from '@/shared/types'
import * as mock from './mock'

export type ConditionCounts = Record<Condition | 'notInspected', number>
/** Each number opens the list with the same name, so the two always match. */
export type ListKind = 'need-repair' | 'critical' | 'open-works' | 'warranties' | 'overdue' | 'photos' | 'tasks'
export type AlertKind = 'critical' | 'requests' | 'approval' | 'overdue' | 'tasks' | 'photos' | 'duplicates' | 'warranties'

export interface AreaRow {
  name: string
  assets: number
  needRepair: number
  openWorks: number
  overdue: number
}

export interface ListItem {
  id: string
  assetId: string
  assetName: string
  condition: Condition | null
  detail: string
}

export interface DashboardSummary {
  counts: { assets: number; needRepair: number; openWorks: number; warrantiesEnding: number }
  byType: { type: AssetType; counts: ConditionCounts }[]
  /** Only what needs attention. A count is never 0. */
  alerts: { kind: AlertKind; count: number }[]
  /** The newest inspections. */
  recent: ListItem[]
  /** Cost of completed works. `month` is "YYYY-MM". Empty for field staff, or when there is nothing to show. */
  expenditure: { month: string; amount: number }[]
  /** Blocks for the district, panchayats for a block. Empty for other roles. */
  areas: AreaRow[]
}

/** The role is only used for sample data. The backend takes it from the signed-in account. */
export const getSummary = (role: Role) => api.get<DashboardSummary>('/dashboard/summary', () => mock.summary(role))
export const getList = (kind: ListKind, role: Role) => api.get<ListItem[]>(`/dashboard/lists/${kind}`, () => mock.list(kind, role))
