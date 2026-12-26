import type { FormEvent } from 'react'
import { useNotSaved } from '@/shared/components/Toast'
import { Button, Field, Input, Panel, Select } from '@/shared/components/ui'
import { daysFromToday, formatDate, formatRupees } from '@/shared/format'
import { addRepair, closeRepair, type NewRepair, type Passport } from '../api'

/** The same list as works.work_type in docs/schema.sql. */
const workTypes: NewRepair['kind'][] = ['construction', 'repair', 'maintenance', 'resurfacing', 'desilting', 'painting', 'electrical', 'other']

export function Repairs({ passport, onError, onSaved }: { passport: Passport; onError: (message: string) => void; onSaved: () => void }) {
  const notSaved = useNotSaved()
  const open = passport.works.filter((w) => w.status === 'open')
  const failed = (e: Error) => onError(e.message)

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    addRepair(passport.asset.id, {
      title: String(form.get('title')),
      kind: form.get('kind') as NewRepair['kind'],
      startedOn: String(form.get('startedOn')),
      cost: Number(form.get('cost')),
      contractor: String(form.get('contractor')),
    }).then((r) => (r.saved ? onSaved() : notSaved('The repair was not added.')), failed)
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Panel title="Open repairs">
        {open.length === 0 && <p className="text-muted">No open repairs. Add one with the form.</p>}
        <ul className="divide-y divide-line">
          {open.map((w) => (
            <li key={w.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
              <div>
                <p className="font-semibold">{w.title}</p>
                <p className="text-sm text-muted">{w.startedOn ? `Started ${formatDate(w.startedOn)}.` : 'Not started.'}{w.cost !== null && ` ${formatRupees(w.cost)}.`}</p>
              </div>
              <Button variant="secondary" onClick={() => closeRepair(w.id).then(() => notSaved('The repair is still open.'), failed)}>Close repair</Button>
            </li>
          ))}
        </ul>
      </Panel>
      <Panel title="Add repair">
        <form onSubmit={submit} className="space-y-4">
          <Field label="Work needed"><Input name="title" required placeholder="Example: Replace damaged valve" /></Field>
          <Field label="Work type">
            <Select name="kind" required defaultValue="">
              <option value="" disabled>Choose a type</option>
              {workTypes.map((t) => <option key={t} value={t}>{t[0].toUpperCase() + t.slice(1)}</option>)}
            </Select>
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Start date"><Input name="startedOn" type="date" required defaultValue={daysFromToday(0)} /></Field>
            <Field label="Estimated cost (₹)"><Input name="cost" type="number" min={0} required inputMode="numeric" /></Field>
          </div>
          <Field label="Contractor"><Input name="contractor" defaultValue={passport.asset.contractor ?? ''} /></Field>
          <Button type="submit">Add repair</Button>
        </form>
      </Panel>
    </div>
  )
}
