import type { FeatureCollection } from 'geojson'
import type { LucideIcon } from 'lucide-react'
import type { LayerSpecification } from 'maplibre-gl'
import type { RouteObject } from 'react-router'

export type Role = 'district' | 'block' | 'panchayat' | 'field'
export type AssetType = 'road' | 'tank' | 'drain' | 'building' | 'pond' | 'streetlight'
export type Condition = 'good' | 'fair' | 'poor' | 'critical'
/** The same list as works.work_type in docs/schema.sql. */
export type WorkKind = 'construction' | 'repair' | 'maintenance' | 'resurfacing' | 'desilting' | 'painting' | 'electrical' | 'other'
export type LngLat = [lng: number, lat: number]

/** All dates are ISO "YYYY-MM-DD" strings. Costs are in rupees. */
export interface Asset {
  id: string
  name: string
  type: AssetType
  condition: Condition
  block: string
  panchayat: string
  lng: number
  lat: number
  builtOn: string
  lastInspectedOn: string
  warrantyEndsOn: string | null
  contractor: string
  cost: number
  specs: Record<string, string>
}

export interface Inspection {
  id: string
  assetId: string
  date: string
  inspector: string
  condition: Condition
  notes: string
}

export interface Work {
  id: string
  assetId: string
  title: string
  kind: WorkKind
  status: 'open' | 'completed'
  startedOn: string
  completedOn: string | null
  cost: number
  contractor: string
  scheme: string
}

/** An earlier work or warranty that a new work may repeat. */
export interface Overlap {
  id: string
  asset: Pick<Asset, 'id' | 'name' | 'type' | 'lng' | 'lat'> & { condition: Condition | null }
  existingWork: string
  workDate: string | null
  cost: number | null
  distanceM: number
  strength: 'Strong match' | 'Possible match'
  reasons: string[]
}

export interface MenuItem {
  label: string
  path: string
  icon: LucideIcon
  group: 'Overview' | 'Field work' | 'Monitoring' | 'Planning'
  /** Position inside the group. */
  order: number
  /** The four lowest numbers a role can see go in the phone bottom bar. */
  phoneOrder?: number
}

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never
export type LayerStyle = DistributiveOmit<Exclude<LayerSpecification, { type: 'background' }>, 'id' | 'source'>

export interface MapLayer {
  id: string
  data: FeatureCollection
  styles: LayerStyle[]
}

/** What the shared map needs to draw a pin. */
export type MapPin = Pick<Asset, 'id' | 'name' | 'type' | 'lng' | 'lat'> & { condition: Condition | null }

/** A layer a feature offers to the main 2D map. It appears there as a toggle. */
export interface MapLayerDefinition {
  id: string
  label: string
  /** On when the map opens. */
  startsOn?: boolean
  load: () => Promise<MapLayer>
}

/** What every features/<name>/index.ts exports as `feature`. */
export interface FeatureModule {
  id: string
  /** Roles that may open this feature. Omit to allow everyone who is signed in. */
  roles?: Role[]
  routes: RouteObject[]
  /** True for screens shown without the menu and before sign-in. */
  standalone?: boolean
  menu?: MenuItem
  mapLayers?: MapLayerDefinition[]
}
