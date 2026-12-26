import { Building2, Droplets, Lightbulb, Route, Waves, Waypoints, type LucideIcon } from 'lucide-react'
import type { AssetType, Condition, Role } from './types'

export const conditions: Condition[] = ['good', 'fair', 'poor', 'critical']
export const conditionLabel: Record<Condition, string> = { good: 'Good', fair: 'Fair', poor: 'Poor', critical: 'Critical' }
/** Same values as the --color-* tokens in index.css, for the map and 3D code that cannot read CSS. */
export const conditionColor: Record<Condition, string> = {
  good: '#2e9e4f',
  fair: '#f2c230',
  poor: '#ee7b22',
  critical: '#d13030',
}

export const assetTypes: AssetType[] = ['road', 'tank', 'drain', 'building', 'pond', 'streetlight']
export const assetTypeLabel: Record<AssetType, string> = {
  road: 'Road',
  tank: 'Overhead tank',
  drain: 'Drain',
  building: 'Building',
  pond: 'Pond',
  streetlight: 'Streetlight',
}
export const assetTypeIcon: Record<AssetType, LucideIcon> = {
  road: Route,
  tank: Droplets,
  drain: Waypoints,
  building: Building2,
  pond: Waves,
  streetlight: Lightbulb,
}

export const roles: Role[] = ['district', 'block', 'panchayat', 'field']
export const roleLabel: Record<Role, string> = {
  district: 'District officer',
  block: 'Block officer',
  panchayat: 'Panchayat',
  field: 'Field staff',
}
/** Sample area each role sees. Later this comes from the signed-in user's profile. */
export const roleArea: Record<Role, string> = {
  district: 'Kanniyakumari district',
  block: 'Rajakkamangalam block',
  panchayat: 'Rajakkamangalam panchayat',
  field: 'Rajakkamangalam panchayat',
}
