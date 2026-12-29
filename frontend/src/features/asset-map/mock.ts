import { assets as sample } from '@/shared/data/assets'
import type { ImportResult, MapAsset, Panchayat } from './api'

export const assets: MapAsset[] = sample.map((a, i) => ({
  id: a.id, name: a.name, type: a.type, condition: a.condition, block: a.block, panchayat: a.panchayat,
  lng: a.lng, lat: a.lat, geometry: { type: 'Point', coordinates: [a.lng, a.lat] },
  lastInspectedOn: a.lastInspectedOn, verified: i !== sample.length - 1, // one asset waits for approval
}))

export const panchayats: Panchayat[] = [...new Map(sample.map((a) => [a.panchayat, { id: a.panchayat, name: a.panchayat, block: a.block }])).values()]

export const importResult: ImportResult = {
  rows: [
    { row: 2, name: 'Sample bus stand drain', problems: [] },
    { row: 3, name: 'Sample school building', problems: ['Latitude and longitude are needed.'] },
  ],
  saved: 0,
}
