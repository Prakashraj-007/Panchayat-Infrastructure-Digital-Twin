import { daysFromToday } from '@/shared/format'
import type { Defect, Report, Road } from './api'

export const roads: Road[] = [
  { id: 'KK-DH-RD-01', name: 'Dharmapuram school road' },
  { id: 'KK-RJ-RD-01', name: 'Rajakkamangalam main link road' },
  { id: 'KK-VL-RD-01', name: 'Vellichanthai hospital road' },
]

const twoPotholes: Defect[] = [
  { kind: 'D40', confidence: 0.86, box: null },
  { kind: 'D40', confidence: 0.71, box: null },
  { kind: 'D00', confidence: 0.64, box: null },
]
const netCracks: Defect[] = [{ kind: 'D20', confidence: null, box: null }]

export const reports: Report[] = [
  { id: 'PR-104', assetId: roads[0].id, road: roads[0].name, takenOn: daysFromToday(-1), photoUrl: null, found: twoPotholes, suggested: 'poor', defects: twoPotholes, condition: 'poor', notes: '', status: 'draft' },
  { id: 'PR-103', assetId: roads[1].id, road: roads[1].name, takenOn: daysFromToday(-3), photoUrl: null, found: [], suggested: null, defects: [], condition: null, notes: '', status: 'draft' },
  { id: 'PR-102', assetId: roads[2].id, road: roads[2].name, takenOn: daysFromToday(-9), photoUrl: null, found: [], suggested: null, defects: netCracks, condition: 'fair', notes: 'Net-like cracks opposite the hospital gate.', status: 'confirmed' },
]

export function report(id: string): Report {
  const found = reports.find((r) => r.id === id)
  if (!found) throw new Error(`No report with ID ${id}.`)
  return found
}
