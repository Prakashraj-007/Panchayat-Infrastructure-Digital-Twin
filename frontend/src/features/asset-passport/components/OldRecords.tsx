import { Link2, Unlink } from 'lucide-react'
import { ActionError, Button, Panel } from '@/shared/components/ui'
import { formatDate } from '@/shared/format'
import { useRole } from '@/shared/role'
import { linkOldRecord, type Passport } from '../api'
import { useSave } from './useSave'

export function OldRecords({ passport, onSaved }: { passport: Passport; onSaved: () => void }) {
  const officer = useRole().role !== 'field'
  const { busy, error, save } = useSave(onSaved)
  const link = (id: string, linked: boolean) => save(() => linkOldRecord(passport.asset.id, id, linked), 'The old record was not changed.')
  const lists = [
    { title: 'Linked to this asset', records: passport.oldRecords.filter((r) => r.linked) },
    { title: 'Not linked to any asset', records: passport.oldRecords.filter((r) => !r.linked) },
  ]
  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      {error && <div className="lg:col-span-2"><ActionError message={error} /></div>}
      {lists.map(({ title, records }) => (
        <Panel key={title} title={title}>
          {records.length === 0 && <p className="text-muted">None.</p>}
          <ul className="divide-y divide-line">
            {records.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div>
                  <p className="font-semibold">{r.title}</p>
                  <p className="text-sm text-muted">{r.source}.{r.date && ` ${formatDate(r.date)}.`}</p>
                </div>
                {officer && (
                  <Button variant="secondary" disabled={busy} onClick={() => link(r.id, !r.linked)}>
                    {r.linked ? <><Unlink size={16} aria-hidden /> Unlink</> : <><Link2 size={16} aria-hidden /> Link</>}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </Panel>
      ))}
    </div>
  )
}
