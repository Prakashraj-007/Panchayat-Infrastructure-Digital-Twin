import { useState, type FormEvent } from 'react'
import { Button, ErrorMessage, Field, Input, Loaded, Page, Panel, SampleNote, Select } from '@/shared/components/ui'
import { daysFromToday } from '@/shared/format'
import { useApi } from '@/shared/hooks/useApi'
import { assetTypeLabel, assetTypes } from '@/shared/labels'
import type { AssetType } from '@/shared/types'
import { checkWork, getWarnings, type OverlapWarning } from '../api'
import { WarningList } from '../components/WarningList'

export function ProposedWorkPage() {
  const recent = useApi('warnings', getWarnings)
  const [checked, setChecked] = useState<OverlapWarning[] | null>(null)
  const [error, setError] = useState('')

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setError('')
    checkWork({
      title: String(form.get('title')),
      assetType: form.get('assetType') as AssetType,
      panchayat: String(form.get('panchayat')),
      startsOn: String(form.get('startsOn')),
      cost: Number(form.get('cost')),
    }).then(setChecked, (reason: Error) => setError(reason.message))
  }

  return (
    <Page title="Duplicate check" intro="Enter a proposed work to see whether it overlaps with work already done or under way.">
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Panel title="Proposed work">
          <form onSubmit={submit} className="space-y-4">
            <Field label="Work title"><Input name="title" required defaultValue="Resurface main link road" /></Field>
            <Field label="Asset type"><Select name="assetType">{assetTypes.map((t) => <option key={t} value={t}>{assetTypeLabel[t]}</option>)}</Select></Field>
            <Field label="Panchayat"><Input name="panchayat" required defaultValue="Rajakkamangalam" /></Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Planned start"><Input name="startsOn" type="date" required defaultValue={daysFromToday(30)} /></Field>
              <Field label="Estimated cost (₹)"><Input name="cost" type="number" min={0} required defaultValue={850000} /></Field>
            </div>
            <Button type="submit" className="w-full">Check for overlaps</Button>
            {error && <ErrorMessage message={error} />}
            <SampleNote>Real matching is not built yet. Every check returns the same sample warnings.</SampleNote>
          </form>
        </Panel>
        <Panel title={checked ? `${checked.length} warnings for this proposal` : 'Recent warnings'}>
          <Loaded result={checked ? { data: checked } : recent}>{(warnings) => <WarningList warnings={warnings} />}</Loaded>
        </Panel>
      </div>
    </Page>
  )
}
