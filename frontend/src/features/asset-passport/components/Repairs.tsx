import type { FormEvent } from 'react'
import { ActionError, Button, ButtonLink, Field, Input, Panel, Select } from '@/shared/components/ui'
import { daysFromToday } from '@/shared/format'
import { workKindLabel, workKinds } from '@/shared/labels'
import { paths } from '@/shared/paths'
import { useRole } from '@/shared/role'
import type { WorkKind } from '@/shared/types'
import { addRepair, type Passport } from '../api'
import { OpenRepair } from './OpenRepair'
import { useSave } from './useSave'

export function Repairs({ passport, onSaved }: { passport: Passport; onSaved: () => void }) {
  const officer = useRole().role !== 'field'
  const { busy, error, save } = useSave(onSaved)
  const open = passport.works.filter((w) => w.status !== 'completed')

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    save(() => addRepair(passport.asset.id, {
      title: String(form.get('title')),
      kind: form.get('kind') as WorkKind,
      startedOn: String(form.get('startedOn')),
      cost: Number(form.get('cost')),
      contractor: String(form.get('contractor')),
    }), 'The repair was not added.')
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <Panel title="Open repairs" aside={<ButtonLink variant="secondary" to={paths.repairRequests}>Repair requests</ButtonLink>}>
        {open.length === 0 && <p className="text-muted">No open repairs.</p>}
        <ul className="divide-y divide-line">
          {open.map((w) => <OpenRepair key={w.id} work={w} photos={passport.photos.filter((p) => p.workId === w.id)} officer={officer} onSaved={onSaved} />)}
        </ul>
      </Panel>
      {officer && (
        <Panel title="Add repair" aside={<ButtonLink variant="secondary" to={paths.duplicates}>Check for duplicates</ButtonLink>}>
          <form onSubmit={submit} className="space-y-4">
            <p className="text-sm text-muted">For work that has already started.</p>
            <Field label="Work needed"><Input name="title" required maxLength={200} placeholder="Example: Replace damaged valve" /></Field>
            <Field label="Work type">
              <Select name="kind" required defaultValue="">
                <option value="" disabled>Choose a type</option>
                {workKinds.map((k) => <option key={k} value={k}>{workKindLabel(k)}</option>)}
              </Select>
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Start date"><Input name="startedOn" type="date" required defaultValue={daysFromToday(0)} /></Field>
              <Field label="Estimated cost (₹)"><Input name="cost" type="number" min={0} step={1} required inputMode="numeric" /></Field>
            </div>
            <Field label="Contractor"><Input name="contractor" maxLength={200} defaultValue={passport.asset.contractor ?? ''} /></Field>
            <ActionError message={error} />
            <Button type="submit" disabled={busy}>Add repair</Button>
          </form>
        </Panel>
      )}
    </div>
  )
}
