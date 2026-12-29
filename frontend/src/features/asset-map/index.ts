import { Map } from 'lucide-react'
import { paths } from '@/shared/paths'
import type { FeatureModule } from '@/shared/types'

export const feature: FeatureModule = {
  id: 'asset-map',
  routes: [
    { path: paths.map, lazy: async () => ({ Component: (await import('./pages/AssetMapPage')).AssetMapPage }) },
    { path: paths.addAsset, lazy: async () => ({ Component: (await import('./pages/AddAssetPage')).AddAssetPage }) },
    { path: `${paths.map}/import`, lazy: async () => ({ Component: (await import('./pages/ImportPage')).ImportPage }) },
  ],
  menu: { label: 'Asset map', path: paths.map, icon: Map, group: 'Overview', order: 2, phoneOrder: 3 },
}
