import { CloudRain } from 'lucide-react'
import { paths } from '@/shared/paths'
import type { FeatureModule } from '@/shared/types'

export const feature: FeatureModule = {
  id: 'rain-inspections',
  routes: [{ path: paths.rain, lazy: async () => ({ Component: (await import('./pages/RainPage')).RainPage }) }],
  menu: { label: 'Rain inspections', path: paths.rain, icon: CloudRain, group: 'Field work', order: 3 },
}
