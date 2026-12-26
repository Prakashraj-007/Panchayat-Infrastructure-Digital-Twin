import { assets } from '@/shared/data/assets'
import { works } from '@/shared/data/history'
import { daysUntil, formatDate, relativeDays } from '@/shared/format'
import { assetTypes } from '@/shared/labels'
import { paths } from '@/shared/paths'
import { inRoleArea } from '@/shared/role'
import type { Asset, Role } from '@/shared/types'
import type { Alert, AreaRow, DashboardSummary } from './api'

const needsRepair = (a: Asset) => a.condition === 'poor' || a.condition === 'critical'
const openWorksFor = (list: Asset[]) => works.filter((w) => w.status === 'open' && list.some((a) => a.id === w.assetId)).length

const area = (name: string, list: Asset[]): AreaRow => ({ name, assets: list.length, needRepair: list.filter(needsRepair).length, openWorks: openWorksFor(list) })

/** Invented monthly spending in rupees, oldest first. The last value is this month. */
const spending: Partial<Record<Role, number[]>> = {
  district: [1840000, 2260000, 1520000, 2980000, 2410000, 1130000],
  block: [610000, 840000, 420000, 960000, 730000, 380000],
  panchayat: [120000, 210000, 65000, 325000, 140000, 146500],
}

function monthName(monthsAgo: number) {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth() - monthsAgo, 1).toLocaleDateString('en-IN', { month: 'short' })
}

export function summary(role: Role): DashboardSummary {
  const mine = assets.filter((a) => inRoleArea(role, a))
  const ending = mine.filter((a) => a.warrantyEndsOn && daysUntil(a.warrantyEndsOn) >= 0 && daysUntil(a.warrantyEndsOn) <= 60)
  const alerts: Alert[] = [
    ...mine.filter((a) => a.condition === 'critical').map((a) => ({ id: `c-${a.id}`, title: `${a.name} is critical`, detail: `Inspected ${formatDate(a.lastInspectedOn)}`, path: paths.asset(a.id) })),
    ...ending
      .sort((a, b) => a.warrantyEndsOn!.localeCompare(b.warrantyEndsOn!))
      .map((a) => ({ id: `w-${a.id}`, title: `Warranty ends ${relativeDays(daysUntil(a.warrantyEndsOn!))}`, detail: a.name, path: role === 'field' ? paths.asset(a.id) : paths.warranty })),
  ].slice(0, 6)

  const groupBy = role === 'district' ? 'block' : role === 'block' ? 'panchayat' : null
  return {
    counts: { assets: mine.length, needRepair: mine.filter(needsRepair).length, openWorks: openWorksFor(mine), warrantiesEnding: ending.length },
    byType: assetTypes.map((type) => {
      const count = (c: Asset['condition']) => mine.filter((a) => a.type === type && a.condition === c).length
      return { type, counts: { good: count('good'), fair: count('fair'), poor: count('poor'), critical: count('critical') } }
    }),
    alerts,
    expenditure: (spending[role] ?? []).map((amount, i, all) => ({ month: monthName(all.length - 1 - i), amount })),
    areas: groupBy ? [...new Set(mine.map((a) => a[groupBy]))].map((name) => area(name, mine.filter((a) => a[groupBy] === name))) : [],
  }
}
