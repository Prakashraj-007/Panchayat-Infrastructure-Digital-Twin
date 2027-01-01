import { CloudUpload, TriangleAlert, Wifi, WifiOff } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/shared/components/ui'
import { useOnline } from '@/shared/hooks/useOnline'
import { usingMock } from '../api'
import { discard, sendAll, tryAgain, useWaiting, type WaitingItem } from '../outbox'

const timeFormat = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })

function WaitingRow({ item }: { item: WaitingItem }) {
  const [deleting, setDeleting] = useState(false)
  const what = item.kind === 'repair' ? 'Repair request' : item.photo ? 'Inspection with a photo' : 'Inspection'
  return (
    <li className="space-y-2 py-3">
      <p>
        <span className="block font-semibold">{item.assetName}</span>
        <span className="text-sm text-muted">{what}, {timeFormat.format(item.createdAt)}</span>
      </p>
      {item.problem && (
        <p className="flex items-start gap-2 text-sm">
          <TriangleAlert size={16} className="mt-0.5 shrink-0 text-critical" aria-hidden />
          <span>
            {item.kind === 'inspection' && item.inspectionSent ? 'The inspection is saved, but the rest was not accepted.' : 'Not accepted.'} {item.problem}
          </span>
        </p>
      )}
      {item.problem && (
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => void tryAgain(item.id)}>Try again</Button>
          <Button variant="secondary" onClick={() => (deleting ? void discard(item.id) : setDeleting(true))}>
            {deleting ? 'Yes, delete it from this phone' : 'Delete'}
          </Button>
        </div>
      )}
    </li>
  )
}

/** Shows the connection, and everything still on this phone that the server does not have. */
export function ConnectionStatus() {
  const online = useOnline()
  const waiting = useWaiting()
  const [sending, setSending] = useState(false)
  const Icon = waiting.length ? CloudUpload : online ? Wifi : WifiOff
  const count = `${waiting.length} ${waiting.length === 1 ? 'update is' : 'updates are'} waiting on this phone`

  async function sendNow() {
    setSending(true)
    await sendAll()
    setSending(false)
  }

  return (
    <section aria-label="Connection" className="card p-4">
      <div className="flex flex-wrap items-center gap-3">
        <Icon size={20} className="shrink-0 text-brand" aria-hidden />
        <p role="status" className="min-w-0 flex-1">
          <span className="block font-semibold">{waiting.length ? count : online ? 'Online' : 'Offline'}</span>
          <span className="text-sm text-muted">
            {usingMock
              ? 'Sample data. Updates are not saved.'
              : !online
                ? 'You can keep working. Updates stay on this phone and are sent when the network returns.'
                : waiting.length
                  ? 'They are sent by themselves while the app is open. Do not sign out or clear the browser before that.'
                  : 'Everything is sent.'}
          </span>
        </p>
        {online && waiting.some((item) => !item.problem) && (
          <Button variant="secondary" disabled={sending} onClick={() => void sendNow()}>{sending ? 'Sending…' : 'Send now'}</Button>
        )}
      </div>
      {waiting.length > 0 && (
        <ul className="mt-3 divide-y divide-line border-t border-line">
          {waiting.map((item) => <WaitingRow key={item.id} item={item} />)}
        </ul>
      )}
    </section>
  )
}
