import { assetById, assets } from '@/shared/data/assets'
import { inspections, works } from '@/shared/data/history'
import { daysFromToday } from '@/shared/format'
import type { Overlap } from '@/shared/types'
import type { Passport, RepairRequest } from './api'

export { assets }

export function passport(id: string): Passport {
  const asset = assetById(id)
  const newest = (a: { date: string }, b: { date: string }) => b.date.localeCompare(a.date)
  return {
    asset,
    inspections: inspections.filter((i) => i.assetId === id).sort(newest).map((i) => ({ ...i, part: null })),
    works: works
      .filter((w) => w.assetId === id)
      .sort((a, b) => b.startedOn.localeCompare(a.startedOn))
      .map((w) => ({ ...w, status: w.status === 'open' ? 'awaiting_check' : w.status, warrantyEndsOn: null, decisionReason: null, part: null })),
    photos: [],
    oldRecords: [
      { id: `OLD-${id}-1`, title: `Asset register entry: ${asset.name}`, source: 'Paper register, page 14', date: asset.builtOn, linked: true },
      { id: `OLD-${id}-2`, title: 'Measurement book extract', source: 'Scanned file', date: asset.builtOn, linked: false },
      { id: `OLD-${id}-3`, title: `${asset.panchayat} maintenance list`, source: 'Old spreadsheet, row 27', date: daysFromToday(-800), linked: false },
    ],
  }
}

const road = assetById('KK-RJ-RD-01')
const tank = assetById('KK-RJ-OT-01')

export const requests: RepairRequest[] = [
  { id: 'REQ-1', assetId: road.id, assetName: road.name, assetType: road.type, description: 'Deep pothole near the school gate', severity: 'poor', status: 'requested', requestedOn: daysFromToday(-2), requestedBy: 'Sample field staff', decidedOn: null, decisionReason: null, photos: [] },
  { id: 'REQ-2', assetId: tank.id, assetName: tank.name, assetType: tank.type, description: 'Paint is fading', severity: 'fair', status: 'rejected', requestedOn: daysFromToday(-30), requestedBy: 'Sample field staff', decidedOn: daysFromToday(-28), decisionReason: 'Painting is planned for next year.', photos: [] },
]

export const overlaps: Overlap[] = [
  { id: 'WRK-002', asset: road, existingWork: 'Edge repair near culvert', workDate: daysFromToday(-20), cost: 140000, distanceM: 0, strength: 'Strong match', reasons: ['Same asset, or part of the same road', 'Same type of work', 'The earlier work is still open'] },
]
