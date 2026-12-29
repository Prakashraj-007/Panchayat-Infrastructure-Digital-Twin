import { assets } from '@/shared/data/assets'
import { works } from '@/shared/data/history'
import { daysFromToday, daysUntil, formatDate } from '@/shared/format'
import { assetTypes } from '@/shared/labels'
import { inRoleArea } from '@/shared/role'
import type { Asset, Role } from '@/shared/types'
import type { DashboardSummary, ListItem, ListKind } from './api'

/** Invented monthly spending in rupees, oldest first. The last value is this month. */
const spending: Partial<Record<Role, number[]>> = {
  district: [1840000, 2260000, 1520000, 2980000, 2410000, 1130000],
  block: [610000, 840000, 420000, 960000, 730000, 380000],
  panchayat: [120000, 210000, 65000, 325000, 140000, 146500],
}

function monthsBack(count: number) {
  const now = new Date()
  const d = new Date(now.getFullYear(), now.getMonth() - count, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

const item = (a: Asset, detail: string, id = a.id): ListItem => ({ id, assetId: a.id, assetName: a.name, condition: a.condition, detail })
const seen = (a: Asset) => `Last inspected ${formatDate(a.lastInspectedOn)}`

function listOf(kind: ListKind, mine: Asset[]): ListItem[] {
  switch (kind) {
    case 'critical':
      return mine.filter((a) => a.condition === 'critical').map((a) => item(a, seen(a)))
    case 'need-repair':
      return [...listOf('critical', mine), ...mine.filter((a) => a.condition === 'poor').map((a) => item(a, seen(a)))]
    case 'open-works':
      return works.filter((w) => w.status === 'open').flatMap((w) => mine.filter((a) => a.id === w.assetId).map((a) => item(a, `${w.title}. In progress`, w.id)))
    case 'warranties':
      return mine
        .filter((a) => a.warrantyEndsOn && daysUntil(a.warrantyEndsOn) >= 0 && daysUntil(a.warrantyEndsOn) <= 60)
        .sort((a, b) => a.warrantyEndsOn!.localeCompare(b.warrantyEndsOn!))
        .map((a) => item(a, `Asset: warranty ends ${formatDate(a.warrantyEndsOn!)}`))
    case 'overdue':
      return mine.filter((a) => a.lastInspectedOn < daysFromToday(-90)).map((a) => item(a, seen(a)))
    default:
      return [] // no sample photos or tasks
  }
}

const inArea = (role: Role) => assets.filter((a) => inRoleArea(role, a))
export const list = (kind: ListKind, role: Role) => listOf(kind, inArea(role))

export function summary(role: Role): DashboardSummary {
  const mine = inArea(role)
  const count = (kind: ListKind, of = mine) => listOf(kind, of).length
  const alertKinds = role === 'field' ? (['critical', 'overdue'] as const) : (['critical', 'overdue', 'warranties'] as const)
  const groupBy = role === 'district' ? 'block' : role === 'block' ? 'panchayat' : null
  return {
    counts: { assets: mine.length, needRepair: count('need-repair'), openWorks: count('open-works'), warrantiesEnding: count('warranties') },
    byType: assetTypes.map((type) => {
      const of = (c: Asset['condition']) => mine.filter((a) => a.type === type && a.condition === c).length
      return { type, counts: { good: of('good'), fair: of('fair'), poor: of('poor'), critical: of('critical'), notInspected: 0 } }
    }),
    alerts: alertKinds.map((kind) => ({ kind, count: count(kind) })).filter((a) => a.count > 0),
    recent: [...mine].sort((a, b) => b.lastInspectedOn.localeCompare(a.lastInspectedOn)).slice(0, 5).map((a) => item(a, `Found ${a.condition} on ${formatDate(a.lastInspectedOn)}`)),
    expenditure: (spending[role] ?? []).map((amount, i, all) => ({ month: monthsBack(all.length - 1 - i), amount })),
    areas: groupBy
      ? [...new Set(mine.map((a) => a[groupBy]))].sort().map((name) => {
          const here = mine.filter((a) => a[groupBy] === name)
          return { name, assets: here.length, needRepair: count('need-repair', here), openWorks: count('open-works', here), overdue: count('overdue', here) }
        })
      : [],
  }
}
