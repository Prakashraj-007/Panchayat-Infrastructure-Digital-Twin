import type { FeatureModule } from '@/shared/types'
import { paths } from '@/shared/paths'

export const feature: FeatureModule = {
  id: 'auth',
  standalone: true,
  routes: [{ path: paths.login, lazy: async () => ({ Component: (await import('./pages/LoginPage')).LoginPage }) }],
}
