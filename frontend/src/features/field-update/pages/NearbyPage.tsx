import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { AssetTypeTag, ConditionBadge, Loaded, Page, SampleNote } from '@/shared/components/ui'
import { useApi } from '@/shared/hooks/useApi'
import { paths } from '@/shared/paths'
import { getNearby } from '../api'
import { ConnectionStatus } from '../components/ConnectionStatus'

export function NearbyPage() {
  return (
    <Page title="Field update" intro="Choose the asset in front of you.">
      <ConnectionStatus />
      <Loaded result={useApi('nearby', getNearby)}>
        {(list) => (
          <ul className="divide-y divide-line rounded-lg border border-line bg-white">
            {list.map(({ asset, distanceM }) => (
              <li key={asset.id}>
                <Link to={paths.fieldUpdateForm(asset.id)} className="flex items-center gap-3 p-4 hover:bg-paper">
                  <span className="w-14 shrink-0 text-lg font-bold tabular-nums">{distanceM} m</span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{asset.name}</span>
                    <span className="mt-1 flex flex-wrap items-center gap-3"><AssetTypeTag type={asset.type} /><ConditionBadge condition={asset.condition} /></span>
                  </span>
                  <ChevronRight size={20} className="shrink-0 text-muted" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Loaded>
      <SampleNote>Distances are samples. They do not use this device’s position yet.</SampleNote>
    </Page>
  )
}
