import { assetById, assets } from '@/shared/data/assets'
import { daysFromToday, daysUntil, formatDate } from '@/shared/format'
import type { NoticeDraft, Warranty } from './api'

export const warranties: Warranty[] = assets
  .flatMap((a) => (a.warrantyEndsOn && daysUntil(a.warrantyEndsOn) <= 60 ? [{ ...a, endsOn: a.warrantyEndsOn }] : []))
  .sort((a, b) => a.endsOn.localeCompare(b.endsOn))
  .map((a) => ({
    assetId: a.id, assetName: a.name, panchayat: a.panchayat, contractor: a.contractor, condition: a.condition, endsOn: a.endsOn,
    inspectBy: daysFromToday(Math.max(1, daysUntil(a.endsOn) - 7)),
  }))

export function notice(assetId: string): NoticeDraft {
  const a = assetById(assetId)
  if (!a.warrantyEndsOn) throw new Error(`${a.name} has no warranty on record.`)
  return {
    assetId,
    assetName: a.name,
    subject: `Defects to be corrected under warranty: ${a.name}`,
    body: `To: ${a.contractor}

The asset "${a.name}" (${a.id}) in ${a.panchayat} panchayat was completed on ${formatDate(a.builtOn)}. The recorded warranty end date is ${formatDate(a.warrantyEndsOn)}.

An inspection on ${formatDate(a.lastInspectedOn)} recorded its condition as "${a.condition}".

Please inspect the asset with our staff and tell us in writing how and when the defects will be corrected.

[Name and designation of the issuing officer]
[Date]`,
  }
}
