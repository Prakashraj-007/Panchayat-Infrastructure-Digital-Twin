import { useMemo, useState, type FormEvent } from 'react'
import { OverlapItem, OverlapList } from '@/shared/components/OverlapList'
import { useNotSaved } from '@/shared/components/Toast'
import { ActionError, Button, ButtonLink, Field, Input, Loaded, Page, Panel, SampleNote, Select, TextArea } from '@/shared/components/ui'
import { daysFromToday } from '@/shared/format'
import { useApi } from '@/shared/hooks/useApi'
import { assetTypeLabel, workKindLabel, workKinds } from '@/shared/labels'
import { paths } from '@/shared/paths'
import type { Overlap, WorkKind } from '@/shared/types'
import { approveWork, checkWork, getAssets, getWarnings, usesSampleData, type OpenWorkWarning, type ProposedWork } from '../api'
import { WarningMap } from '../components/WarningMap'

function OpenWarnings({ warnings }: { warnings: OpenWorkWarning[] }) {
  const overlaps = useMemo(() => warnings.map((w) => w.overlap), [warnings])
  if (!warnings.length) return <p className="text-muted">No open work repeats an earlier one.</p>
  return (
    <div className="space-y-4">
      <WarningMap overlaps={overlaps} />
      <ul className="divide-y divide-line">
        {warnings.map((w) => (
          <li key={w.id} className="space-y-2 py-4 last:pb-0">
            <p>Open work: <span className="font-semibold">{w.workTitle}</span></p>
            {w.reason && <p className="text-sm whitespace-pre-line">Reason given: {w.reason}</p>}
            <OverlapItem overlap={w.overlap} />
          </li>
        ))}
      </ul>
    </div>
  )
}

export function ProposedWorkPage() {
  const notSaved = useNotSaved()
  const assets = useApi('assets', getAssets)
  const [version, setVersion] = useState(0)
  const open = useApi(`warnings:${version}`, getWarnings)
  // The result belongs to the work that was checked. Changing the form clears it.
  const [checked, setChecked] = useState<{ work: ProposedWork; overlaps: Overlap[] } | null>(null)
  const [savedFor, setSavedFor] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError('')
    try {
      await action()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Something went wrong. Try again.')
    } finally {
      setBusy(false)
    }
  }

  function check(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const work: ProposedWork = {
      assetId: String(form.get('assetId')),
      title: String(form.get('title')),
      kind: form.get('kind') as WorkKind,
      startsOn: String(form.get('startsOn')),
      cost: Number(form.get('cost')),
      reason: '',
    }
    setSavedFor('')
    run(async () => setChecked({ work, overlaps: await checkWork(work) }))
  }

  function approve(e: FormEvent<HTMLFormElement>, work: ProposedWork) {
    e.preventDefault()
    const reason = String(new FormData(e.currentTarget).get('reason') ?? '')
    run(async () => {
      if (!(await approveWork({ ...work, reason })).saved) return notSaved('The work was not approved.')
      setChecked(null)
      setSavedFor(work.assetId)
      setVersion((v) => v + 1)
    })
  }

  return (
    <Page title="Duplicate check" intro="Enter a proposed work to see whether it repeats work already done, under way or under warranty.">
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Panel title="Proposed work">
          <Loaded result={assets}>
            {(list) => (
              <form onSubmit={check} onChange={() => setChecked(null)} className="space-y-4">
                <Field label="Asset" hint="For a road, choose the segment if it has segments">
                  <Select name="assetId" required defaultValue="">
                    <option value="" disabled>Choose an asset</option>
                    {list.map((a) => <option key={a.id} value={a.id}>{a.name} ({assetTypeLabel[a.type]}, {a.id})</option>)}
                  </Select>
                </Field>
                <Field label="Work title"><Input name="title" required maxLength={200} /></Field>
                <Field label="Work type">
                  <Select name="kind" defaultValue="repair">{workKinds.map((k) => <option key={k} value={k}>{workKindLabel(k)}</option>)}</Select>
                </Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Planned start"><Input name="startsOn" type="date" required defaultValue={daysFromToday(0)} /></Field>
                  <Field label="Estimated cost (₹)"><Input name="cost" type="number" min={0} step={1} required inputMode="numeric" /></Field>
                </div>
                <Button type="submit" className="w-full" disabled={busy}>Check for overlaps</Button>
                {usesSampleData && <SampleNote>With sample data, every check returns the same warnings.</SampleNote>}
              </form>
            )}
          </Loaded>
        </Panel>
        <div className="space-y-4">
          <ActionError message={error} />
          {savedFor && (
            <Panel title="Work approved">
              <p className="mb-3 text-muted">It is saved as approved, not started.</p>
              <ButtonLink variant="secondary" to={`${paths.asset(savedFor)}?tab=repairs`}>Open its repairs</ButtonLink>
            </Panel>
          )}
          {checked ? (
            <Panel title={checked.overlaps.length ? `Warnings for this work: ${checked.overlaps.length}` : 'No overlaps found'}>
              <div className="space-y-4">
                <WarningMap overlaps={checked.overlaps} />
                <OverlapList overlaps={checked.overlaps} />
                <form onSubmit={(e) => approve(e, checked.work)} className="space-y-4 rounded-md bg-paper p-4">
                  {checked.overlaps.length > 0 && <Field label="Why is this work still needed?" hint="Saved with the work"><TextArea name="reason" required maxLength={1000} /></Field>}
                  <Button type="submit" disabled={busy}>Approve this work</Button>
                </form>
              </div>
            </Panel>
          ) : (
            <Panel title="Open works that may repeat earlier ones">
              <Loaded result={open}>{(warnings) => <OpenWarnings warnings={warnings} />}</Loaded>
            </Panel>
          )}
        </div>
      </div>
    </Page>
  )
}
