import { CopyCheck } from 'lucide-react'
import { paths } from '@/shared/paths'
import type { FeatureModule } from '@/shared/types'

export const feature: FeatureModule = {
  id: 'duplicate-alerts',
  roles: ['district', 'block', 'panchayat'],
  routes: [{ path: paths.duplicates, lazy: async () => ({ Component: (await import('./pages/ProposedWorkPage')).ProposedWorkPage }) }],
  menu: { label: 'Duplicate check', path: paths.duplicates, icon: CopyCheck, group: 'Planning', order: 2 },
}
