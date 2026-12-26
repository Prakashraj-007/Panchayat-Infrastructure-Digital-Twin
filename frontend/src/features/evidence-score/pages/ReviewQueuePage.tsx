import { Link } from 'react-router'
import { Loaded, Page } from '@/shared/components/ui'
import { formatDate } from '@/shared/format'
import { useApi } from '@/shared/hooks/useApi'
import { paths } from '@/shared/paths'
import { getQueue } from '../api'
import { Meter } from '../components/Meter'

export function ReviewQueuePage() {
  return (
    <Page title="Evidence review" intro="Finished works waiting for a check, weakest proof first. The score shows how complete the proof is, not how good the work is.">
      <Loaded result={useApi('queue', getQueue)}>
        {(queue) => (
          <ul className="divide-y divide-line rounded-lg border border-line bg-white">
            {queue.map((q) => (
              <li key={q.id}>
                <Link to={paths.evidenceDetail(q.id)} className="grid items-center gap-x-6 gap-y-3 p-4 hover:bg-paper sm:grid-cols-[1fr_12rem]">
                  <span>
                    <span className="block font-semibold">{q.work}</span>
                    <span className="block text-sm text-muted">{q.assetName}. Sent {formatDate(q.submittedOn)}.</span>
                  </span>
                  <span className="space-y-1">
                    <span className="block font-semibold tabular-nums">{q.score} of 100</span>
                    <Meter value={q.score} max={100} label="Evidence score" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Loaded>
    </Page>
  )
}
