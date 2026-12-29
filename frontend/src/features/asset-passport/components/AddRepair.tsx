import { useState, type FormEvent } from 'react'
import { ActionError, Button, Field, Input, Panel, Select } from '@/shared/components/ui'
import { daysFromToday } from '@/shared/format'
import { useApi } from '@/shared/hooks/useApi'
import { workKindLabel, workKinds } from '@/shared/labels'
import type { WorkKind } from '@/shared/types'
import { addRepair, getAssetOverlaps, type PassportAsset } from '../api'
import { OverlapCheck } from './OverlapCheck'
import { useSave } from './useSave'

export function AddRepair({ asset, onSaved }: { asset: PassportAsset; onSaved: () => void }) {
  const { busy, error, save } = useSave(onSaved)
  const [kind, setKind] = useState<WorkKind | ''>('')
  const [startedOn, setStartedOn] = useState(daysFromToday(0))
  // The check needs the type of work, so it waits until one is chosen.
  const result = useApi(`${asset.id}:${kind}:${startedOn}`, async () => (kind ? getAssetOverlaps(asset.id, kind, startedOn) : []))

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!kind) return
    const form = new FormData(e.currentTarget)
    save(() => addRepair(asset.id, {
      title: String(form.get('title')),
      kind,
      startedOn,
      cost: Number(form.get('cost')),
      contractor: String(form.get('contractor')),
      reason: String(form.get('reason') ?? ''),
    }), 'The repair was not added.')
  }

  return (
    <Panel title="Add repair">
      <form onSubmit={submit} className="space-y-4">
        <p className="text-sm text-muted">For work that has already started.</p>
        <Field label="Work needed"><Input name="title" required maxLength={200} placeholder="Example: Replace damaged valve" /></Field>
        <Field label="Work type">
          <Select required value={kind} onChange={(e) => setKind(e.target.value as WorkKind)}>
            <option value="" disabled>Choose a type</option>
            {workKinds.map((k) => <option key={k} value={k}>{workKindLabel(k)}</option>)}
          </Select>
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Start date"><Input type="date" required value={startedOn} onChange={(e) => e.target.value && setStartedOn(e.target.value)} /></Field>
          <Field label="Estimated cost (₹)"><Input name="cost" type="number" min={0} step={1} required inputMode="numeric" /></Field>
        </div>
        <Field label="Contractor"><Input name="contractor" maxLength={200} defaultValue={asset.contractor ?? ''} /></Field>
        {kind && <OverlapCheck result={result} />}
        <ActionError message={error} />
        <Button type="submit" disabled={busy || !result.data}>Add repair</Button>
      </form>
    </Panel>
  )
}
