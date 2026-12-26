import { daysFromToday } from '@/shared/format'
import type { DraftReport } from './api'

export const reports: DraftReport[] = [
  { id: 'PR-104', assetId: 'KK-DH-RD-01', road: 'Dharmapuram school road', takenOn: daysFromToday(-1), defect: 'Pothole', severity: 'critical', position: 'About 380 m from the start', description: 'Two potholes and one long crack on the left side of the lane.', status: 'draft' },
  { id: 'PR-103', assetId: 'KK-RJ-RD-01', road: 'Rajakkamangalam main link road', takenOn: daysFromToday(-3), defect: 'Broken edge', severity: 'poor', position: 'Near the culvert', description: 'The road edge has broken away for about 4 m.', status: 'draft' },
  { id: 'PR-102', assetId: 'KK-VL-RD-01', road: 'Vellichanthai hospital road', takenOn: daysFromToday(-9), defect: 'Loose paver blocks', severity: 'fair', position: 'Opposite the hospital gate', description: 'Several paver blocks have come loose.', status: 'confirmed' },
]

export function report(id: string): DraftReport {
  const found = reports.find((r) => r.id === id)
  if (!found) throw new Error(`No report with ID ${id}.`)
  return found
}
