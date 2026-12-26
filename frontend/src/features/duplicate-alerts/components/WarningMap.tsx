import { useMemo } from 'react'
import { MapContainer } from '@/shared/map/MapContainer'
import type { Asset, LngLat, Overlap } from '@/shared/types'

/** The map colours a pin by condition, so an asset not inspected yet has none. */
export function WarningMap({ overlaps }: { overlaps: Overlap[] }) {
  const pins = useMemo(() => {
    const byId = new Map(overlaps.filter((o) => o.asset.condition).map((o) => [o.asset.id, o.asset]))
    // The shared map only reads a pin's position, type, name and condition.
    return [...byId.values()] as unknown as Asset[]
  }, [overlaps])
  const fitTo = useMemo(() => overlaps.map((o): LngLat => [o.asset.lng, o.asset.lat]), [overlaps])
  if (!overlaps.length) return null
  return <MapContainer className="h-56 rounded-md" pins={pins} fitTo={fitTo} />
}
