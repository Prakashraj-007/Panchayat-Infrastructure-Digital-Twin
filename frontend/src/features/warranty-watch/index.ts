import { ShieldAlert } from 'lucide-react'
import { paths } from '@/shared/paths'
import type { FeatureModule } from '@/shared/types'

export const feature: FeatureModule = {
  id: 'warranty-watch',
  roles: ['district', 'block', 'panchayat'],
  routes: [
    { path: paths.warranty, lazy: async () => ({ Component: (await import('./pages/WarrantyPage')).WarrantyPage }) },
    { path: `${paths.warranty}/:id/notice`, lazy: async () => ({ Component: (await import('./pages/NoticePage')).NoticePage }) },
  ],
  menu: { label: 'Warranty watch', path: paths.warranty, icon: ShieldAlert, group: 'Monitoring', order: 3 },
}
