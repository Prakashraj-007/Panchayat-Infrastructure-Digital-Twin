import { assetById } from '@/shared/data/assets'
import type { AssetType } from '@/shared/types'
import type { NearbyAsset, UpdateForm } from './api'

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

export function updateForm(id: string): UpdateForm {
  const asset = assetById(id)
  return { asset, checklist: checklists[asset.type] }
}
