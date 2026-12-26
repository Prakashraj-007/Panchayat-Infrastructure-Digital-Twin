import { assets } from '@/shared/data/assets'
import type { AssetModel, ModelType } from './api'

const types: ModelType[] = ['tank', 'building', 'pond', 'streetlight']
const rotations: Record<string, number> = { 'KK-RJ-BL-01': 25, 'KK-DH-BL-01': -20, 'KK-TH-BL-01': 40 }

export const models: AssetModel[] = assets.flatMap((a) => {
  const type = types.find((t) => t === a.type)
  return type ? [{ assetId: a.id, name: a.name, panchayat: a.panchayat, type, condition: a.condition, lng: a.lng, lat: a.lat, rotation: rotations[a.id] ?? 0 }] : []
})
