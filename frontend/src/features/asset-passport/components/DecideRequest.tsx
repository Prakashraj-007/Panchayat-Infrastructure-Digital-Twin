import { useState, type FormEvent } from 'react'
import { OverlapList } from '@/shared/components/OverlapList'
import { ActionError, Button, Field, Input, Loaded, Select, TextArea } from '@/shared/components/ui'
import { daysFromToday } from '@/shared/format'
import { useApi } from '@/shared/hooks/useApi'
import { workKindLabel, workKinds } from '@/shared/labels'
import type { WorkKind } from '@/shared/types'
import { approveRequest, getRequestOverlaps, rejectRequest, type RepairRequest } from '../api'
import { useSave } from './useSave'

export function DecideRequest({ request, onSaved }: { request: RepairRequest; onSaved: () => void }) {
  const { busy, error, save } = useSave(onSaved)
  const [kind, setKind] = useState<WorkKind>('repair')
  const [startsOn, setStartsOn] = useState(daysFromToday(0))
  // The warnings depend on the type of work and the date, so they are looked up again when either changes.
  const result = useApi(`${request.id}:${kind}:${startsOn}`, () => getRequestOverlaps(request.id, kind, startsOn))
  const repeats = !!result.data?.length

  function approve(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    save(() => approveRequest(request.id, {
      title: String(form.get('title')),
      kind,
      startsOn,
      cost: Number(form.get('cost')),
      contractor: String(form.get('contractor')),
      reason: String(form.get('reason') ?? ''),
    }), 'The request was not approved.')
  }

  function reject(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const reason = String(new FormData(e.currentTarget).get('reason'))
    save(() => rejectRequest(request.id, reason), 'The request was not rejected.')
  }

  return (
    <div className="space-y-4">
      <ActionError message={error} />
      <form onSubmit={approve} className="space-y-4 rounded-md bg-paper p-4">
        <p className="font-semibold">Approve</p>
        <Field label="Work title"><Input name="title" required maxLength={200} defaultValue={request.description.slice(0, 200)} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Work type">
            <Select value={kind} onChange={(e) => setKind(e.target.value as WorkKind)}>
              {workKinds.map((k) => <option key={k} value={k}>{workKindLabel(k)}</option>)}
            </Select>
          </Field>
          <Field label="Planned start"><Input type="date" required value={startsOn} onChange={(e) => e.target.value && setStartsOn(e.target.value)} /></Field>
          <Field label="Estimated cost (₹)"><Input name="cost" type="number" min={0} step={1} required inputMode="numeric" /></Field>
          <Field label="Contractor"><Input name="contractor" maxLength={200} /></Field>
        </div>
        <div className="rounded-md border border-line bg-white p-4">
          <p className="mb-3 font-semibold">Duplicate work and warranty check</p>
          <Loaded result={result}>
            {(overlaps) => (overlaps.length ? <OverlapList overlaps={overlaps} /> : <p className="text-muted">Nothing found.</p>)}
          </Loaded>
        </div>
        {repeats && <Field label="Why is this work still needed?"><TextArea name="reason" required maxLength={1000} /></Field>}
        <Button type="submit" disabled={busy || !result.data}>Approve repair</Button>
      </form>
      <form onSubmit={reject} className="space-y-4 rounded-md bg-paper p-4">
        <p className="font-semibold">Reject</p>
        <Field label="Reason" hint="The person who asked will see this"><TextArea name="reason" required maxLength={1000} /></Field>
        <Button type="submit" variant="secondary" disabled={busy}>Reject request</Button>
      </form>
    </div>
  )
}
