import { api } from '@/shared/api/client'
import type { Asset } from '@/shared/types'
import * as mock from './mock'

export interface RankedRepair {
  rank: number
  asset: Asset
  estimate: number
  reasons: string[]
}

export const getRanking = () => api.get<RankedRepair[]>('/repair-priority/ranking', () => mock.ranking)
