import { assetById } from '@/shared/data/assets'
import type { RankedRepair } from './api'

const rows: [id: string, estimate: number, reasons: string[]][] = [
  ['KK-TH-OT-01', 1250000, ['Critical condition with cracked columns', 'A failure could injure people', 'Supplies drinking water', 'Oldest tank in the sample']],
  ['KK-VT-DR-01', 175000, ['Critical condition with a collapsed section', 'Homes nearby can flood', 'Still under warranty']],
  ['KK-DH-RD-01', 900000, ['Critical condition on two segments', 'Used by school children', 'Potholes came back after the last repair']],
  ['KK-VL-BL-01', 640000, ['Poor condition with roof leaks', 'Used as a school', 'Repaired once this year']],
  ['KK-CH-PD-01', 420000, ['Poor condition of the raised edge', 'Risk grows in the monsoon', 'Supplies irrigation water']],
  ['KK-RJ-RD-01', 1100000, ['Poor condition overall', 'Main link to the block office', 'Warranty ends soon']],
  ['KK-DH-DR-01', 210000, ['Poor condition', 'Serves the market area']],
  ['KK-RJ-SL-01', 6500, ['Critical: the light is not working', 'Dark junction', 'Low cost and quick to fix']],
  ['KK-CH-DR-01', 95000, ['Poor condition', 'Side wall was repaired recently']],
]

export const ranking: RankedRepair[] = rows.map(([id, estimate, reasons], i) => ({ rank: i + 1, asset: assetById(id), estimate, reasons }))
