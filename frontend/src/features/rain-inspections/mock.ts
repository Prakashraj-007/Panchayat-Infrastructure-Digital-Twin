import { assetById } from '@/shared/data/assets'
import type { RainInspection, RainPlan } from './api'

const row = (id: string, reason: string, checklist: string[]): RainInspection => ({ asset: assetById(id), reason, checklist })

const drain = ['Water is flowing', 'Blockages removed', 'Walls and cover slabs safe', 'Nearby houses not flooded']
const pond = ['Raised edge has no cracks or seepage', 'Outlet is clear', 'Water is below the danger mark', 'People kept away from weak parts']
const road = ['Standing water marked', 'Culverts are clear', 'New potholes noted', 'Warning signs placed if needed']

export const plan: RainPlan = {
  rainfallMm: 120,
  hours: 24,
  inspections: [
    row('KK-VT-DR-01', 'Critical condition, and one section has collapsed.', drain),
    row('KK-CH-PD-01', 'Earthen edge in poor condition.', pond),
    row('KK-DH-DR-01', 'Poor condition, next to the market.', drain),
    row('KK-RJ-RD-01', 'Road with a culvert and poor segments.', road),
    row('KK-RJ-PD-01', 'Edge was strengthened recently and needs a check.', pond),
  ],
}
