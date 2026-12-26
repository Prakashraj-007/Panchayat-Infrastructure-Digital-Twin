import type { FormEvent } from 'react'
import { PhotoPicker } from '@/shared/components/PhotoPicker'
import { ActionError, Button, Field, Input, TextArea } from '@/shared/components/ui'
import { daysFromToday, formatDate, formatRupees } from '@/shared/format'
import { addWorkPhoto, closeRepair, sendBack, startRepair, type PassportWork, type Photo } from '../api'
import { statusLabel } from './labels'
import { Photos } from './Photos'
import { useSave } from './useSave'

export function OpenRepair({ work, photos, officer, onSaved }: { work: PassportWork; photos: Photo[]; officer: boolean; onSaved: () => void }) {
  const { busy, error, save } = useSave(onSaved)
  const checking = work.status === 'awaiting_check'
  const started = checking || work.status === 'in_progress'

  function close(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    save(() => closeRepair(work.id, {
      completedOn: String(form.get('completedOn')),
      cost: Number(form.get('cost')),
      warrantyEndsOn: String(form.get('warrantyEndsOn')) || null,
    }), 'The repair is still open.')
  }

  function refuse(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const reason = String(new FormData(e.currentTarget).get('reason'))
    save(() => sendBack(work.id, reason), 'The repair was not sent back.')
  }

  return (
    <li className="space-y-4 py-4 first:pt-0 last:pb-0">
      <div>
        <p className="font-semibold">{work.title}</p>
        <p className="text-sm font-semibold text-brand">{statusLabel[work.status]}</p>
        <p className="text-sm text-muted">
          {work.startedOn && `${started ? 'Started' : 'Planned start'} ${formatDate(work.startedOn)}.`}
          {work.cost !== null && ` ${formatRupees(work.cost)}.`}{work.contractor && ` ${work.contractor}.`}
        </p>
        {work.decisionReason && <p className="mt-1 text-sm whitespace-pre-line">Note: {work.decisionReason}</p>}
      </div>
      <Photos photos={photos} />
      <ActionError message={error} />

      <div className="grid gap-3 sm:grid-cols-2">
        <PhotoPicker label="Add before photo" hint={busy ? 'Saving' : 'Saved when you choose it'} onPick={(file) => save(() => addWorkPhoto(work.id, 'before', file), 'The photo was not uploaded.')} />
        {started && <PhotoPicker label="Add after photo" hint={busy ? 'Saving' : 'Sends the repair for checking'} onPick={(file) => save(() => addWorkPhoto(work.id, 'after', file), 'The photo was not uploaded.')} />}
      </div>

      {officer && !started && (
        <Button disabled={busy} onClick={() => save(() => startRepair(work.id), 'The repair was not started.')}>Mark as started</Button>
      )}
      {officer && work.status === 'in_progress' && <p className="text-sm text-muted">Add an after photo when the work is finished. Then you can check and close it.</p>}
      {officer && checking && (
        <>
          <form onSubmit={close} className="space-y-4 rounded-md bg-paper p-4">
            <p className="font-semibold">Work is good: close the repair</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Completed on"><Input name="completedOn" type="date" required min={work.startedOn ?? undefined} max={daysFromToday(0)} defaultValue={daysFromToday(0)} /></Field>
              <Field label="Final cost (₹)"><Input name="cost" type="number" min={0} step={1} required inputMode="numeric" defaultValue={work.cost ?? ''} /></Field>
            </div>
            <Field label="Warranty ends on" hint="Leave empty if there is no warranty"><Input name="warrantyEndsOn" type="date" /></Field>
            <Button type="submit" disabled={busy}>Close repair</Button>
          </form>
          <form onSubmit={refuse} className="space-y-4 rounded-md bg-paper p-4">
            <p className="font-semibold">Work is not good: send it back</p>
            <Field label="Reason"><TextArea name="reason" required maxLength={1000} /></Field>
            <Button type="submit" variant="secondary" disabled={busy}>Send back</Button>
          </form>
        </>
      )}
    </li>
  )
}
