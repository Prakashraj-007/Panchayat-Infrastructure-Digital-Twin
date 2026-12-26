import { assetById, assets } from '@/shared/data/assets'
import { inspections, works } from '@/shared/data/history'
import { daysFromToday } from '@/shared/format'
import type { Passport } from './api'

export { assets }

export function passport(id: string): Passport {
  const asset = assetById(id)
  const newest = (a: { date: string }, b: { date: string }) => b.date.localeCompare(a.date)
  return {
    asset,
    inspections: inspections.filter((i) => i.assetId === id).sort(newest),
    works: works.filter((w) => w.assetId === id).sort((a, b) => b.startedOn.localeCompare(a.startedOn)),
    oldRecords: [
      { id: `OLD-${id}-1`, title: `Asset register entry: ${asset.name}`, source: 'Paper register, page 14', date: asset.builtOn, linked: true },
      { id: `OLD-${id}-2`, title: 'Measurement book extract', source: 'Scanned file', date: asset.builtOn, linked: false },
      { id: `OLD-${id}-3`, title: `${asset.panchayat} maintenance list`, source: 'Old spreadsheet, row 27', date: daysFromToday(-800), linked: false },
    ],
  }
}
