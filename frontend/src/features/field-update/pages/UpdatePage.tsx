import { useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router'
import { Checklist } from '@/shared/components/Checklist'
import { PhotoPicker } from '@/shared/components/PhotoPicker'
import { useNotSaved } from '@/shared/components/Toast'
import { Button, ButtonLink, ErrorMessage, Field, Loaded, Page, Panel, Select, TextArea } from '@/shared/components/ui'
import { useApi } from '@/shared/hooks/useApi'
import { conditionLabel, conditions } from '@/shared/labels'
import { paths } from '@/shared/paths'
import type { Condition } from '@/shared/types'
import { getUpdateForm, sendUpdate } from '../api'
import { ConnectionStatus } from '../components/ConnectionStatus'

export function UpdatePage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const notSaved = useNotSaved()
  const [error, setError] = useState('')

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    sendUpdate({ assetId: id, condition: form.get('condition') as Condition, notes: String(form.get('notes')) }).then(
      () => {
        notSaved('The field update was not sent.')
        navigate(paths.fieldUpdate)
      },
      (reason: Error) => setError(reason.message),
    )
  }

  return (
    <Loaded result={useApi(id, () => getUpdateForm(id))}>
      {({ asset, checklist }) => (
        <Page title={asset.name} intro={asset.id} actions={<ButtonLink variant="secondary" to={paths.asset(asset.id)}>Open passport</ButtonLink>}>
          <ConnectionStatus />
          <form onSubmit={submit} className="grid gap-6 lg:grid-cols-2">
            <Panel title="Photo"><PhotoPicker label="Take a photo" /></Panel>
            <Panel title="What you see" className="space-y-4">
              <Field label="Condition">
                <Select name="condition" defaultValue={asset.condition}>{conditions.map((c) => <option key={c} value={c}>{conditionLabel[c]}</option>)}</Select>
              </Field>
              <Checklist legend="Checklist" items={checklist} />
              <Field label="Notes"><TextArea name="notes" placeholder="Anything else worth recording" /></Field>
              {error && <ErrorMessage message={error} />}
              <Button type="submit" className="w-full">Send update</Button>
            </Panel>
          </form>
        </Page>
      )}
    </Loaded>
  )
}
