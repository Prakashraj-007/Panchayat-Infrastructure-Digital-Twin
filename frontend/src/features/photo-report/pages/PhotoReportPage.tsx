import { useState } from 'react'
import { useNavigate } from 'react-router'
import { PhotoPicker } from '@/shared/components/PhotoPicker'
import { Button, ErrorMessage, Loaded, Page, Panel, SampleNote } from '@/shared/components/ui'
import { useApi } from '@/shared/hooks/useApi'
import { paths } from '@/shared/paths'
import { createDraft, getReports } from '../api'
import { ReportList } from '../components/ReportList'

export function PhotoReportPage() {
  const reports = useApi('reports', getReports)
  const navigate = useNavigate()
  const [picked, setPicked] = useState(false)
  const [error, setError] = useState('')
  const make = () => createDraft().then((d) => navigate(`${paths.photoReport}/${d.id}`), (e: Error) => setError(e.message))

  return (
    <Page title="Photo report" intro="Turn a road photo into a draft report, then check it before it counts.">
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="New report" className="space-y-4">
          <PhotoPicker label="Take or choose a road photo" onPick={() => setPicked(true)} />
          <Button className="w-full" onClick={make}>{picked ? 'Make draft report' : 'Try with the sample photo'}</Button>
          {error && <ErrorMessage message={error} />}
          <SampleNote>Photos are not analysed yet. Every photo opens the same sample draft.</SampleNote>
        </Panel>
        <Panel title="Reports"><Loaded result={reports}>{(list) => <ReportList reports={list} />}</Loaded></Panel>
      </div>
    </Page>
  )
}
