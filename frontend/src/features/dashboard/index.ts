import { LayoutDashboard } from 'lucide-react'
import { paths } from '@/shared/paths'
import type { FeatureModule } from '@/shared/types'

export const feature: FeatureModule = {
  id: 'dashboard',
  routes: [
    { path: paths.dashboard, lazy: async () => ({ Component: (await import('./pages/DashboardPage')).DashboardPage }) },
    { path: `${paths.dashboard}/:kind`, lazy: async () => ({ Component: (await import('./pages/ListPage')).ListPage }) },
  ],
  menu: { label: 'Dashboard', path: paths.dashboard, icon: LayoutDashboard, group: 'Overview', order: 1, phoneOrder: 2 },
}
