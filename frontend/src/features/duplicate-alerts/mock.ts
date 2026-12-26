import { assetById } from '@/shared/data/assets'
import { daysFromToday } from '@/shared/format'
import type { OverlapWarning } from './api'

export const warnings: OverlapWarning[] = [
  { id: 'DUP-1', asset: assetById('KK-RJ-RD-01'), existingWork: 'Edge repair near culvert', workDate: daysFromToday(-20), distanceM: 0, strength: 'Strong match', reasons: ['Same road', 'The existing work is still open', 'Similar type of work'] },
  { id: 'DUP-2', asset: assetById('KK-RJ-SL-01'), existingWork: 'Driver replacement', workDate: daysFromToday(-5), distanceM: 65, strength: 'Possible match', reasons: ['Within 100 m', 'May need the same road closure'] },
]
