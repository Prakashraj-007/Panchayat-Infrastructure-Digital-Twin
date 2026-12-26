import { Loaded, Page, SampleNote } from '@/shared/components/ui'
import { useApi } from '@/shared/hooks/useApi'
import { getRanking } from '../api'
import { RankedItem } from '../components/RankedItem'

export function PriorityPage() {
  return (
    <Page title="Repair priority" intro="Which repairs to do first, and why. Open a row to see its reasons.">
      <SampleNote>The order is a sample set by hand. Officers make the final decision.</SampleNote>
      <Loaded result={useApi('ranking', getRanking)}>
        {(list) => <ol className="divide-y divide-line rounded-lg border border-line bg-white">{list.map((i) => <RankedItem key={i.asset.id} item={i} />)}</ol>}
      </Loaded>
    </Page>
  )
}
