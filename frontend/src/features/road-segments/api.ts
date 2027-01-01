import { api } from '@/shared/api/client'
import type { Condition, LngLat } from '@/shared/types'
import * as mock from './mock'

export interface SegmentHistoryItem {
  kind: 'inspection' | 'work'
  date: string | null
  title: string
  detail: string
}

export interface RoadSegment {
  id: string
  /** Distance from the start of the road, in metres. */
  fromM: number
  toM: number
  condition: Condition | null
  finding: string
  line: LngLat[]
  history: SegmentHistoryItem[]
}

export interface SegmentedRoad {
  assetId: string
  name: string
  panchayat: string
  lengthM: number
  line: LngLat[]
  segments: RoadSegment[]
}

export interface SplitResult {
  created: number
  total: number
}

export const getRoads = () => api.get<SegmentedRoad[]>('/road-segments/roads', () => mock.roads)
export const splitRoad = (assetId: string) =>
  api.post<SplitResult>(`/road-segments/roads/${assetId}/split`, {}, () => ({ created: 0, total: 0 }))
