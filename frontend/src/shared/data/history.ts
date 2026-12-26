import { daysFromToday } from '../format'
import type { AssetType, Condition, Inspection, Work } from '../types'
import { assets } from './assets'

/* SAMPLE DATA. Invented inspections and works for the sample assets. */
const notes: Record<Condition, string> = {
  good: 'No visible defects. Continue routine inspection.',
  fair: 'Minor wear seen. Recheck at the next routine visit.',
  poor: 'Clear damage seen. Repair should be planned.',
  critical: 'Serious damage seen. Needs urgent attention.',
}
const better: Record<Condition, Condition> = { good: 'good', fair: 'good', poor: 'fair', critical: 'poor' }

export const inspections: Inspection[] = assets.flatMap((a, i) => {
  const sinceLast = 180 + (i % 4) * 20
  const last = Math.round((Date.now() - new Date(`${a.lastInspectedOn}T00:00:00`).getTime()) / 86_400_000)
  const age = Math.round((Date.now() - new Date(`${a.builtOn}T00:00:00`).getTime()) / 86_400_000)
  const latest: Inspection = { id: `INS-${a.id}-2`, assetId: a.id, date: a.lastInspectedOn, inspector: 'Sample field staff', condition: a.condition, notes: notes[a.condition] }
  if (last + sinceLast >= age) return [latest]
  const before = better[a.condition]
  return [latest, { id: `INS-${a.id}-1`, assetId: a.id, date: daysFromToday(-last - sinceLast), inspector: 'Sample overseer', condition: before, notes: notes[before] }]
})

const constructionTitle: Record<AssetType, string> = {
  road: 'Road construction', tank: 'Tank construction', drain: 'Drain construction',
  building: 'Building construction', pond: 'Pond renovation', streetlight: 'Streetlight installation',
}

const construction: Work[] = assets.map((a) => ({
  id: `WRK-${a.id}-0`, assetId: a.id, title: constructionTitle[a.type], kind: 'construction', status: 'completed',
  startedOn: a.builtOn, completedOn: a.builtOn, cost: a.cost, contractor: a.contractor, scheme: 'Sample scheme',
}))

type RepairRow = [assetId: string, title: string, kind: Exclude<Work['kind'], 'construction'>, startDaysAgo: number, endDaysAgo: number | null, cost: number]
const repairRows: RepairRow[] = [
  ['KK-RJ-RD-01', 'Pothole patching, chainage 0.4 to 0.9 km', 'repair', 310, 302, 185000],
  ['KK-RJ-RD-01', 'Edge repair near culvert', 'repair', 20, null, 140000],
  ['KK-RJ-OT-01', 'Tank cleaning and valve replacement', 'maintenance', 150, 148, 42000],
  ['KK-RJ-SL-01', 'Driver replacement', 'electrical', 5, null, 6500],
  ['KK-RJ-PD-01', 'Bund strengthening', 'repair', 95, 80, 210000],
  ['KK-DH-RD-01', 'Emergency pothole filling', 'repair', 60, 57, 96000],
  ['KK-DH-DR-01', 'Desilting before monsoon', 'desilting', 200, 196, 38000],
  ['KK-DH-BL-01', 'Painting', 'painting', 120, 110, 54000],
  ['KK-TH-OT-01', 'Column crack repair', 'repair', 8, null, 380000],
  ['KK-TH-RD-01', 'Joint sealing', 'maintenance', 45, 41, 72000],
  ['KK-CH-PD-01', 'Desilting', 'desilting', 160, 140, 260000],
  ['KK-CH-DR-01', 'Side wall repair', 'repair', 25, 18, 88000],
  ['KK-VT-DR-01', 'Collapsed section repair', 'repair', 3, null, 175000],
  ['KK-VL-BL-01', 'Roof leak repair', 'repair', 75, 66, 132000],
  ['KK-VL-DR-01', 'Cover slab replacement', 'repair', 15, 11, 47000],
]

export const works: Work[] = [
  ...construction,
  ...repairRows.map(([assetId, title, kind, start, end, cost], i): Work => ({
    id: `WRK-${String(i + 1).padStart(3, '0')}`, assetId, title, kind,
    status: end === null ? 'open' : 'completed',
    startedOn: daysFromToday(-start), completedOn: end === null ? null : daysFromToday(-end),
    cost, contractor: `Sample Contractor ${'ABCD'[i % 4]}`, scheme: 'Sample maintenance fund',
  })),
]
