import { api } from '@/shared/api/client'
import type { Asset, Overlap, WorkKind } from '@/shared/types'
import * as mock from './mock'

export type AssetChoice = Pick<Asset, 'id' | 'name' | 'type'>

export interface ProposedWork {
  assetId: string
  title: string
  kind: WorkKind
  startsOn: string
  cost: number
  /** Needed only when the check finds something. */
  reason: string
}

/** An open work and the earlier work it may repeat. */
export interface OpenWorkWarning {
  id: string
  workTitle: string
  workAssetId: string
  reason: string | null
  overlap: Overlap
}

export const usesSampleData = import.meta.env.VITE_USE_MOCK !== 'false'

export const getAssets = () => api.get<AssetChoice[]>('/duplicate-alerts/assets', () => mock.assets)
export const getWarnings = () => api.get<OpenWorkWarning[]>('/duplicate-alerts/warnings', () => mock.warnings)
export const checkWork = (work: ProposedWork) => api.post<Overlap[]>('/duplicate-alerts/check', work, () => mock.overlaps)
export const approveWork = (work: ProposedWork) => api.post<{ saved: boolean }>('/duplicate-alerts/works', work, () => ({ saved: false }))
