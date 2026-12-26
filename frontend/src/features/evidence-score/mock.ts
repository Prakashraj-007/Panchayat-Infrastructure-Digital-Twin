import { assetById } from '@/shared/data/assets'
import { daysFromToday } from '@/shared/format'
import type { EvidenceItem, ScoreReason } from './api'

const checks: [label: string, max: number, full: string, missing: string][] = [
  ['Before and after photos', 30, 'Both photos are present.', 'One photo is missing or unclear.'],
  ['GPS near the asset', 25, 'Photos were taken within 20 m.', 'Photo position is far away or missing.'],
  ['Photo date fits the work', 20, 'Dates fall inside the work period.', 'The date does not match the work period.'],
  ['Checklist filled', 15, 'All items are answered.', 'Some items are blank.'],
  ['Second person confirmed', 10, 'An overseer confirmed the visit.', 'Nobody else has confirmed.'],
]

function evidence(id: string, assetId: string, work: string, daysAgo: number, points: number[]): EvidenceItem {
  const reasons = checks.map(([label, maxPoints, full, missing], i): ScoreReason => ({ label, maxPoints, points: points[i], detail: points[i] === maxPoints ? full : missing }))
  return { id, assetId, assetName: assetById(assetId).name, work, submittedOn: daysFromToday(-daysAgo), score: points.reduce((a, b) => a + b, 0), reasons }
}

export const queue: EvidenceItem[] = [
  evidence('EV-31', 'KK-DH-RD-01', 'Emergency pothole filling', 2, [15, 0, 20, 8, 0]),
  evidence('EV-30', 'KK-CH-DR-01', 'Side wall repair', 4, [30, 10, 20, 8, 0]),
  evidence('EV-29', 'KK-VL-DR-01', 'Cover slab replacement', 6, [30, 25, 10, 15, 0]),
  evidence('EV-28', 'KK-RJ-RD-01', 'Pothole patching, chainage 0.4 to 0.9 km', 7, [30, 25, 20, 15, 10]),
]

export function item(id: string): EvidenceItem {
  const found = queue.find((q) => q.id === id)
  if (!found) throw new Error(`No evidence with ID ${id}.`)
  return found
}
