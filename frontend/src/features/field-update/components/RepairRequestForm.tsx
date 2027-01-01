import { CheckCircle2 } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { useNotSaved } from '@/shared/components/Toast'
import { ActionError, Button, Field, Panel, Select, TextArea } from '@/shared/components/ui'
import { conditionLabel, conditions } from '@/shared/labels'
import { paths } from '@/shared/paths'
import type { Condition } from '@/shared/types'
import { sendRepairRequest } from '../api'

export function RepairRequestForm({
  assetId,
  inspectionId,
  defaultSeverity,
}: {
  assetId: string
  inspectionId: string
  defaultSeverity: Condition
}) {
  const notSaved = useNotSaved()
  const [requestId] = useState(() => crypto.randomUUID())
  const [severity, setSeverity] = useState<Condition>(defaultSeverity)
  const [description, setDescription] = useState('')
  const [busy, setBusy] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')
  const inFlight = useRef(false)

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (inFlight.current || submitted) return
    const trimmed = description.trim()
    if (!trimmed) {
      setError('Describe the repair needed.')
      return
    }
    inFlight.current = true
    setBusy(true)
    setError('')
    try {
      const result = await sendRepairRequest({
        id: requestId,
        inspectionId,
        severity,
        description: trimmed,
      })
      if (result.saved) {
        setSubmitted(true)
      } else {
        notSaved('The repair request was not sent.')
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The repair request could not be sent. Try again.')
    } finally {
      inFlight.current = false
      setBusy(false)
    }
  }

  return (
    <Panel title="Request repair" className="space-y-4">
      <p className="text-sm text-muted">
        Send a repair request linked to the inspection you just saved. A panchayat or block officer reviews and approves it in Asset passport.
      </p>
      {submitted ? (
        <p role="status" className="flex items-start gap-2 rounded-md border border-brand/30 bg-brand-soft p-3 text-sm text-brand-dark">
          <CheckCircle2 size={18} className="mt-0.5 shrink-0" aria-hidden />
          <span>
            Repair request sent. An officer can review it in the{' '}
            <Link to={paths.asset(assetId)} className="font-semibold underline">asset passport</Link>.
          </span>
        </p>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <Field label="Severity">
            <Select name="severity" value={severity} disabled={busy} onChange={(e) => setSeverity(e.target.value as Condition)}>
              {conditions.map((c) => <option key={c} value={c}>{conditionLabel[c]}</option>)}
            </Select>
          </Field>
          <Field label="What needs repair">
            <TextArea
              name="description"
              required
              maxLength={1000}
              disabled={busy}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Example: Deep pothole near the school gate"
            />
          </Field>
          <ActionError message={error} />
          <Button type="submit" disabled={busy}>
            {busy ? 'Sending request…' : 'Send repair request'}
          </Button>
        </form>
      )}
    </Panel>
  )
}
