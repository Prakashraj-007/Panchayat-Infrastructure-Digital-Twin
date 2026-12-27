import { useState } from 'react'
import { useNavigate } from 'react-router'
import { PhotoPicker } from '@/shared/components/PhotoPicker'
import { ActionError, Button, Field, Loaded, Page, Panel, SampleNote, Select } from '@/shared/components/ui'
import { useApi } from '@/shared/hooks/useApi'
import { paths } from '@/shared/paths'
import { createDraft, getReports, getRoads, usesSampleData, type Road } from '../api'
import { ReportList } from '../components/ReportList'

export function PhotoReportPage() {
  const roads = useApi('roads', getRoads)
  const reports = useApi('reports', getReports)
  return (
    <Page title="Photo report" intro="Turn a road photo into a draft report, then check it before it counts.">
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="New report"><Loaded result={roads}>{(list) => <NewReport roads={list} />}</Loaded></Panel>
        <Panel title="Reports"><Loaded result={reports}>{(list) => <ReportList reports={list} />}</Loaded></Panel>
      </div>
    </Page>
  )
}

function NewReport({ roads }: { roads: Road[] }) {
  const navigate = useNavigate()
  const [roadId, setRoadId] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  function make() {
    if (!file) return
    setSending(true)
    setError('')
    createDraft(roadId, file).then(
      (draft) => navigate(`${paths.photoReport}/${encodeURIComponent(draft.id)}`),
      (e: Error) => {
        setError(e.message)
        setSending(false)
      },
    )
  }

  if (!roads.length) return <p className="text-muted">There are no roads in your area yet.</p>
  return (
    <div className="space-y-4">
      <Field label="Road">
        <Select required value={roadId} onChange={(e) => setRoadId(e.target.value)}>
          <option value="" disabled>Choose the road</option>
          {roads.map((r) => <option key={r.id} value={r.id}>{r.name} ({r.id})</option>)}
        </Select>
      </Field>
      <PhotoPicker label="Take or choose a road photo" hint="Uploaded when you make the draft" onPick={setFile} />
      <ActionError message={error} />
      <Button className="w-full" disabled={!roadId || !file || sending} onClick={make}>{sending ? 'Making the draft…' : 'Make draft report'}</Button>
      <SampleNote>
        {usesSampleData
          ? 'Sample data. Your photo is not uploaded, and every photo opens the same sample draft.'
          : 'The AI is not connected yet, so the draft starts with no defects. Add them on the next screen.'}
      </SampleNote>
    </div>
  )
}
