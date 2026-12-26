import { api } from '@/shared/api/client'
import type { Condition, LngLat } from '@/shared/types'
import * as mock from './mock'

export interface RoadSegment {
  id: string
  /** Distance from the start of the road, in metres. */
  fromM: number
  toM: number
  condition: Condition
  finding: string
  line: LngLat[]
}

export interface SegmentedRoad {
  assetId: string
  name: string
  panchayat: string
  segments: RoadSegment[]
}

export const getRoads = () => api.get<SegmentedRoad[]>('/road-segments/roads', () => mock.roads)
