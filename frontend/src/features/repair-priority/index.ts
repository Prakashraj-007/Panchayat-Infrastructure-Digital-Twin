import { ListOrdered } from 'lucide-react'
import { paths } from '@/shared/paths'
import type { FeatureModule } from '@/shared/types'

export const feature: FeatureModule = {
  id: 'repair-priority',
  roles: ['district', 'block', 'panchayat'],
  routes: [{ path: paths.priority, lazy: async () => ({ Component: (await import('./pages/PriorityPage')).PriorityPage }) }],
  menu: { label: 'Repair priority', path: paths.priority, icon: ListOrdered, group: 'Planning', order: 1 },
}
