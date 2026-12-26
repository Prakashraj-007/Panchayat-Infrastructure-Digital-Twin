import { api } from '@/shared/api/client'
import type { Asset, AssetType } from '@/shared/types'
import * as mock from './mock'

export interface ProposedWork {
  title: string
  assetType: AssetType
  panchayat: string
  startsOn: string
  cost: number
}

export interface OverlapWarning {
  id: string
  asset: Asset
  existingWork: string
  workDate: string
  distanceM: number
  strength: 'Strong match' | 'Possible match'
  reasons: string[]
}

export const getWarnings = () => api.get<OverlapWarning[]>('/duplicate-alerts/warnings', () => mock.warnings)
export const checkWork = (work: ProposedWork) => api.post<OverlapWarning[]>('/duplicate-alerts/check', work, () => mock.warnings)
