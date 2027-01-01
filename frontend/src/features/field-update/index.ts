import { MapPin } from 'lucide-react'
import { paths } from '@/shared/paths'
import type { FeatureModule } from '@/shared/types'

// Updates kept on the phone are sent from any screen, as soon as there is a connection.
if (import.meta.env.VITE_USE_MOCK === 'false') void import('./outbox').then((outbox) => outbox.startSending()).catch(() => null)

export const feature: FeatureModule = {
  id: 'field-update',
  roles: ['panchayat', 'field'],
  routes: [
    { path: paths.fieldUpdate, lazy: async () => ({ Component: (await import('./pages/NearbyPage')).NearbyPage }) },
    { path: `${paths.fieldUpdate}/:id`, lazy: async () => ({ Component: (await import('./pages/UpdatePage')).UpdatePage }) },
  ],
  menu: { label: 'Field update', path: paths.fieldUpdate, icon: MapPin, group: 'Field work', order: 1, phoneOrder: 1 },
}
