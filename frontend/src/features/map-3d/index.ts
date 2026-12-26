import { Box } from 'lucide-react'
import { paths } from '@/shared/paths'
import type { FeatureModule } from '@/shared/types'

export const feature: FeatureModule = {
  id: 'map-3d',
  routes: [{ path: paths.map3d, lazy: async () => ({ Component: (await import('./pages/Map3dPage')).Map3dPage }) }],
  menu: { label: '3D map', path: paths.map3d, icon: Box, group: 'Overview', order: 3, phoneOrder: 6 },
}
