import { ClipboardList } from 'lucide-react'
import { paths } from '@/shared/paths'
import type { FeatureModule } from '@/shared/types'

export const feature: FeatureModule = {
  id: 'asset-passport',
  routes: [
    { path: paths.assets, lazy: async () => ({ Component: (await import('./pages/AssetListPage')).AssetListPage }) },
    { path: paths.repairRequests, lazy: async () => ({ Component: (await import('./pages/RequestsPage')).RequestsPage }) },
    { path: `${paths.assets}/:id`, lazy: async () => ({ Component: (await import('./pages/PassportPage')).PassportPage }) },
  ],
  menu: { label: 'Assets', path: paths.assets, icon: ClipboardList, group: 'Overview', order: 4, phoneOrder: 4 },
}
