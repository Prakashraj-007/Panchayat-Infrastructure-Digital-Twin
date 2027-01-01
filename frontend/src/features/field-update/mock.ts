import { assetById } from '@/shared/data/assets'
import { daysFromToday } from '@/shared/format'
import type { AssetType } from '@/shared/types'
import type { FieldTask, NearbyAsset, TaskKind, UpdateForm } from './api'

/** Keep in step with backend/app/features/field_update/checklists.py. */
const checklists: Record<AssetType, string[]> = {
  road: ['Potholes checked', 'Edges and shoulders checked', 'Side drains clear', 'Signs visible'],
  tank: ['Columns checked for cracks', 'No leaks seen', 'Ladder and railing safe', 'Lid closed'],
  drain: ['Water flows freely', 'Silt level checked', 'Cover slabs in place', 'No wall collapse'],
  building: ['Roof checked for leaks', 'Walls checked for cracks', 'Toilets working', 'Wiring looks safe'],
  pond: ['Raised edge intact', 'Inlet and outlet clear', 'Water level noted', 'Warning sign in place'],
  streetlight: ['Lamp works', 'Pole is upright', 'No exposed wires', 'Timer or sensor works'],
}

/** Fixed distances. Real ones will be worked out from the phone's GPS. */
export const nearby: NearbyAsset[] = (
  [['KK-RJ-SL-01', 40], ['KK-RJ-RD-01', 85], ['KK-RJ-OT-01', 130], ['KK-RJ-BL-01', 210], ['KK-RJ-PD-01', 340]] as const
).map(([id, distanceM]) => ({ asset: assetById(id), distanceM }))

const task = (id: string, kind: TaskKind, reason: string, due: number): FieldTask => {
  const { name, type } = assetById(id)
  return { id: `${id}-${kind}`, assetId: id, assetName: name, assetType: type, kind, reason, checklist: [], dueOn: daysFromToday(due) }
}

export const tasks: FieldTask[] = [
  task('KK-RJ-OT-01', 'routine', 'Inspect every 28 days', -5),
  task('KK-RJ-RD-01', 'warranty', 'Warranty ends soon', 3),
  task('KK-RJ-PD-01', 'routine', 'Inspect every 90 days', 6),
]

export function updateForm(id: string): UpdateForm {
  const asset = assetById(id)
  return { asset, checklist: checklists[asset.type], parts: [], tasks: tasks.filter((t) => t.assetId === id) }
}
