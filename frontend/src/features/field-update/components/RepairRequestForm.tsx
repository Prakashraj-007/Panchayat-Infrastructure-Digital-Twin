import { CheckCircle2 } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { useNotSaved } from '@/shared/components/Toast'
import { ActionError, Button, Field, Panel, Select, TextArea } from '@/shared/components/ui'
import { conditionLabel, conditions } from '@/shared/labels'
import type { Condition } from '@/shared/types'
import { submit } from '../outbox'
import { newId } from '../phoneStore'
import { usingMock } from '../api'

export function RepairRequestForm({ assetName, inspectionId, condition }: { assetName: string; inspectionId: string; condition: Condition }) {
  const notSaved = useNotSaved()
  const [requestId] = useState(newId)
  const [severity, setSeverity] = useState<Condition>(condition === 'good' ? 'fair' : condition)
  const [description, setDescription] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState('')
  const [error, setError] = useState('')
  const inFlight = useRef(false)

  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (inFlight.current) return
    if (!description.trim()) return setError('Describe the repair needed.')
    if (usingMock) return notSaved('The repair request was not sent.')
    inFlight.current = true
    setBusy(true)
    setError('')
    try {
      const result = await submit(assetName, {
        kind: 'repair', request: { id: requestId, inspectionId, severity, description: description.trim() },
      })
      if (result.state === 'refused') setError(result.message)
      else setDone(result.state === 'sent'
        ? 'Repair request sent. An officer will decide on it.'
        : 'Repair request kept on this phone. It is sent when the network returns.')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The repair request could not be sent. Try again.')
    } finally {
      inFlight.current = false
      setBusy(false)
    }
  }

  return (
    <Panel title="Does it need a repair?" className="space-y-4">
      {done ? (
        <p role="status" className="flex items-start gap-2 rounded-md border border-brand/30 bg-brand-soft p-3 text-sm text-brand-dark">
          <CheckCircle2 size={18} className="mt-0.5 shrink-0" aria-hidden /> {done}
        </p>
      ) : (
        <form onSubmit={send} className="space-y-4">
          <p className="text-sm text-muted">If you found a defect, ask for a repair. An officer approves or rejects it.</p>
          <Field label="How bad is it">
            <Select name="severity" value={severity} disabled={busy} onChange={(e) => setSeverity(e.target.value as Condition)}>
              {conditions.map((c) => <option key={c} value={c}>{conditionLabel[c]}</option>)}
            </Select>
          </Field>
          <Field label="What needs repair">
            <TextArea name="description" required maxLength={1000} disabled={busy} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Example: Deep pothole near the school gate" />
          </Field>
          <ActionError message={error} />
          <Button type="submit" disabled={busy}>{busy ? 'Sending…' : 'Request repair'}</Button>
        </form>
      )}
    </Panel>
  )
}
