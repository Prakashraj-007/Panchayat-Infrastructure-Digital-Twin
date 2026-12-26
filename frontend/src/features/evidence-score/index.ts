import { FileCheck } from 'lucide-react'
import { paths } from '@/shared/paths'
import type { FeatureModule } from '@/shared/types'

export const feature: FeatureModule = {
  id: 'evidence-score',
  roles: ['district', 'block', 'panchayat'],
  routes: [
    { path: paths.evidence, lazy: async () => ({ Component: (await import('./pages/ReviewQueuePage')).ReviewQueuePage }) },
    { path: `${paths.evidence}/:id`, lazy: async () => ({ Component: (await import('./pages/ScorePage')).ScorePage }) },
  ],
  menu: { label: 'Evidence review', path: paths.evidence, icon: FileCheck, group: 'Monitoring', order: 2 },
}
