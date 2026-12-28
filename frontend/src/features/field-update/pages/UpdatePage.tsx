import { CheckCircle2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router'
import { PhotoPicker } from '@/shared/components/PhotoPicker'
import { useNotSaved } from '@/shared/components/Toast'
import { ActionError, Button, ButtonLink, Field, Loaded, Page, Panel, Select, TextArea } from '@/shared/components/ui'
import { useApi } from '@/shared/hooks/useApi'
import { conditionLabel, conditions } from '@/shared/labels'
import { paths } from '@/shared/paths'
import type { Condition } from '@/shared/types'
import { getUpdateForm, sendUpdate, type UpdateForm } from '../api'
import { ChecklistInput } from '../components/ChecklistInput'
import { ConnectionStatus } from '../components/ConnectionStatus'

function InspectionForm({ asset, checklist }: UpdateForm) {
  const notSaved = useNotSaved()
  const [condition, setCondition] = useState<Condition>(asset.condition)
  const [checked, setChecked] = useState<Record<string, boolean>>({})
  const [notes, setNotes] = useState('')
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  function toggleItem(item: string, value: boolean) {
    setChecked((prev) => ({ ...prev, [item]: value }))
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setBusy(true)
    setError('')
    setSaved(false)
    const answers = Object.fromEntries(checklist.map((item) => [item, Boolean(checked[item])]))
    try {
      const result = await sendUpdate({
        assetId: asset.id,
        condition,
        checklist: answers,
        notes,
        capturedAt: new Date().toISOString(),
      })
      if (result.saved) {
        setSaved(true)
        setChecked({})
        setNotes('')
      } else {
        notSaved('The field update was not sent.')
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The inspection could not be saved. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-6 lg:grid-cols-2">
      <Panel title="Photo"><PhotoPicker label="Take a photo" /></Panel>
      <Panel title="What you see" className="space-y-4">
        <Field label="Condition">
          <Select name="condition" value={condition} onChange={(e) => setCondition(e.target.value as Condition)}>
            {conditions.map((c) => <option key={c} value={c}>{conditionLabel[c]}</option>)}
          </Select>
        </Field>
        <ChecklistInput legend="Checklist" items={checklist} values={checked} onChange={toggleItem} />
        <Field label="Notes">
          <TextArea
            name="notes"
            maxLength={2000}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Anything else worth recording"
          />
        </Field>
        {saved && (
          <p role="status" className="flex items-start gap-2 rounded-md border border-brand/30 bg-brand-soft p-3 text-sm text-brand-dark">
            <CheckCircle2 size={18} className="mt-0.5 shrink-0" aria-hidden />
            <span>
              Inspection saved. View it in the{' '}
              <Link to={paths.asset(asset.id)} className="font-semibold underline">asset passport</Link>, or submit another update below.
            </span>
          </p>
        )}
        <ActionError message={error} />
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? 'Saving…' : 'Send update'}
        </Button>
      </Panel>
    </form>
  )
}

export function UpdatePage() {
  const { id = '' } = useParams()

  return (
    <Loaded result={useApi(id, () => getUpdateForm(id))}>
      {(form) => (
        <Page title={form.asset.name} intro={form.asset.id} actions={<ButtonLink variant="secondary" to={paths.asset(form.asset.id)}>Open passport</ButtonLink>}>
          <ConnectionStatus />
          <InspectionForm key={form.asset.id} {...form} />
        </Page>
      )}
    </Loaded>
  )
}
