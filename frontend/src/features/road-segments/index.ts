import { Route } from 'lucide-react'
import { paths } from '@/shared/paths'
import type { FeatureModule } from '@/shared/types'

export const feature: FeatureModule = {
  id: 'road-segments',
  routes: [{ path: paths.roadSegments, lazy: async () => ({ Component: (await import('./pages/RoadSegmentsPage')).RoadSegmentsPage }) }],
  menu: { label: 'Road segments', path: paths.roadSegments, icon: Route, group: 'Monitoring', order: 1 },
  mapLayers: [{ id: 'road-segments', label: 'Road segments (200 m)', startsOn: true, load: async () => (await import('./components/segmentLayer')).loadSegmentLayer() }],
}
