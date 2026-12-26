import { Camera } from 'lucide-react'
import { paths } from '@/shared/paths'
import type { FeatureModule } from '@/shared/types'

export const feature: FeatureModule = {
  id: 'photo-report',
  routes: [
    { path: paths.photoReport, lazy: async () => ({ Component: (await import('./pages/PhotoReportPage')).PhotoReportPage }) },
    { path: `${paths.photoReport}/:id`, lazy: async () => ({ Component: (await import('./pages/ReviewDraftPage')).ReviewDraftPage }) },
  ],
  menu: { label: 'Photo report', path: paths.photoReport, icon: Camera, group: 'Field work', order: 2, phoneOrder: 5 },
}
