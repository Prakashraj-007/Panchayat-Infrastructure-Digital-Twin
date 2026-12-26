import { useMemo } from 'react'
import { Facts, Panel } from '@/shared/components/ui'
import { daysUntil, formatDate, formatRupees, relativeDays } from '@/shared/format'
import { MapContainer } from '@/shared/map/MapContainer'
import type { Asset, LngLat } from '@/shared/types'

export function Details({ asset }: { asset: Asset }) {
  const pins = useMemo(() => [asset], [asset])
  const fitTo = useMemo<LngLat[]>(() => [[asset.lng, asset.lat]], [asset])
  const warranty = asset.warrantyEndsOn
  return (
    <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
      <div className="space-y-6">
        <Panel title="Record">
          <Facts items={[
            ['Block', asset.block],
            ['Panchayat', asset.panchayat],
            ['Built', formatDate(asset.builtOn)],
            ['Last inspected', formatDate(asset.lastInspectedOn)],
            ['Cost', formatRupees(asset.cost)],
            ['Contractor', asset.contractor],
            ['Warranty', warranty ? `${daysUntil(warranty) < 0 ? 'Ended' : 'Ends'} ${formatDate(warranty)}, ${relativeDays(daysUntil(warranty))}` : 'None on record'],
          ]} />
        </Panel>
        <Panel title="Measurements"><Facts items={Object.entries(asset.specs)} /></Panel>
      </div>
      <Panel title="Location">
        <MapContainer className="h-72 rounded-md" pins={pins} fitTo={fitTo} />
        <p className="mt-2 text-sm text-muted tabular-nums">{asset.lat.toFixed(4)} N, {asset.lng.toFixed(4)} E (approximate)</p>
      </Panel>
    </div>
  )
}
