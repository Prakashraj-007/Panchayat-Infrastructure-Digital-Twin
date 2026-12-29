import { paths } from '@/shared/paths'
import type { AlertKind, ListKind } from '../api'

/** This feature's own page, so its address is not in shared/paths.ts. */
export const listPath = (kind: ListKind) => `${paths.dashboard}/${kind}`

export const lists: Record<ListKind, { title: string; intro: string }> = {
  'need-repair': { title: 'Assets that need repair', intro: 'Condition is poor or critical.' },
  critical: { title: 'Critical assets', intro: 'The latest inspection found these in critical condition.' },
  'open-works': { title: 'Open works', intro: 'Works that are not completed yet.' },
  warranties: { title: 'Warranties ending soon', intro: 'These end within 60 days. Check for defects before then.' },
  overdue: { title: 'Overdue inspections', intro: 'The routine inspection date has passed.' },
  photos: { title: 'Doubtful photos', intro: 'The app could not fully trust these photos. An officer should check them.' },
  tasks: { title: 'Open tasks', intro: 'Routine, rain and warranty checks still to be done.' },
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

export const alerts: Record<AlertKind, { text: (n: number) => string; path: string }> = {
  critical: { text: (n) => plural(n, 'critical asset', 'critical assets'), path: listPath('critical') },
  requests: { text: (n) => plural(n, 'repair request waiting', 'repair requests waiting'), path: paths.repairRequests },
  approval: { text: (n) => plural(n, 'new asset to approve', 'new assets to approve'), path: `${paths.map}?waiting=1` },
  overdue: { text: (n) => plural(n, 'inspection overdue', 'inspections overdue'), path: listPath('overdue') },
  tasks: { text: (n) => plural(n, 'open task', 'open tasks'), path: listPath('tasks') },
  photos: { text: (n) => plural(n, 'doubtful photo to check', 'doubtful photos to check'), path: listPath('photos') },
  duplicates: { text: (n) => plural(n, 'duplicate work warning', 'duplicate work warnings'), path: paths.duplicates },
  warranties: { text: (n) => plural(n, 'warranty ending within 60 days', 'warranties ending within 60 days'), path: listPath('warranties') },
}
