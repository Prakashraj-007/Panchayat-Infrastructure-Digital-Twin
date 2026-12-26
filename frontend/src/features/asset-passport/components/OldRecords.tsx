import { Link2 } from 'lucide-react'
import { useNotSaved } from '@/shared/components/Toast'
import { Button, Panel } from '@/shared/components/ui'
import { formatDate } from '@/shared/format'
import { linkOldRecord, type Passport } from '../api'

export function OldRecords({ passport, onError }: { passport: Passport; onError: (message: string) => void }) {
  const notSaved = useNotSaved()
  const link = (id: string) => linkOldRecord(passport.asset.id, id).then(() => notSaved('The old record was not linked.'), (e: Error) => onError(e.message))
  const lists = [
    { title: 'Linked to this asset', records: passport.oldRecords.filter((r) => r.linked) },
    { title: 'Possible matches', records: passport.oldRecords.filter((r) => !r.linked) },
  ]
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {lists.map(({ title, records }) => (
        <Panel key={title} title={title}>
          <ul className="divide-y divide-line">
            {records.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div>
                  <p className="font-semibold">{r.title}</p>
                  <p className="text-sm text-muted">{r.source}.{r.date && ` ${formatDate(r.date)}.`}</p>
                </div>
                {!r.linked && <Button variant="secondary" onClick={() => link(r.id)}><Link2 size={16} aria-hidden /> Link</Button>}
              </li>
            ))}
          </ul>
        </Panel>
      ))}
    </div>
  )
}
