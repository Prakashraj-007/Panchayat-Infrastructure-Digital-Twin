import { assetById, assets } from '@/shared/data/assets'
import { daysFromToday } from '@/shared/format'
import type { Overlap } from '@/shared/types'
import type { OpenWorkWarning } from './api'

export { assets }

export const overlaps: Overlap[] = [
  { id: 'DUP-1', asset: assetById('KK-RJ-RD-01'), existingWork: 'Edge repair near culvert', workDate: daysFromToday(-20), cost: 140000, distanceM: 0, strength: 'Strong match', reasons: ['Same asset, or part of the same road', 'Same type of work', 'The earlier work is still open'] },
  { id: 'DUP-2', asset: assetById('KK-RJ-SL-01'), existingWork: 'Driver replacement', workDate: daysFromToday(-5), cost: 6500, distanceM: 6, strength: 'Possible match', reasons: ['6 m away', 'Same type of work', 'The earlier work is still open'] },
]

export const warnings: OpenWorkWarning[] = [
  { id: 'OPEN-1', workTitle: 'Resurface main link road', workAssetId: 'KK-RJ-RD-01', reason: null, overlap: overlaps[0] },
]
