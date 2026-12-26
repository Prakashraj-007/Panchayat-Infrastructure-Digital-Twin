import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { RoadPicture } from '@/shared/components/RoadPicture'
import { useNotSaved } from '@/shared/components/Toast'
import { Button, ButtonLink, ConditionBadge, ErrorMessage, Facts, Field, Input, Loaded, Page, Panel, SampleNote, Select, TextArea } from '@/shared/components/ui'
import { formatDate } from '@/shared/format'
import { useApi } from '@/shared/hooks/useApi'
import { conditionLabel, conditions } from '@/shared/labels'
import { paths } from '@/shared/paths'
import type { Condition } from '@/shared/types'
import { confirmReport, getReport, type DraftReport } from '../api'

export function ReviewDraftPage() {
  const { id = '' } = useParams()
  return <Loaded result={useApi(id, () => getReport(id))}>{(report) => <Review key={report.id} initial={report} />}</Loaded>
}

function Review({ initial }: { initial: DraftReport }) {
  const [report, setReport] = useState(initial)
  const [editing, setEditing] = useState(false)
  const [error, setError] = useState('')
  const notSaved = useNotSaved()
  const navigate = useNavigate()
  const set = (key: keyof DraftReport) => (e: { target: { value: string } }) => setReport({ ...report, [key]: e.target.value })

  function confirm() {
    confirmReport(report).then(() => {
      notSaved('The report is still a draft.')
      navigate(paths.photoReport)
    }, (e: Error) => setError(e.message))
  }

  return (
    <Page title={`Report ${report.id}`} intro={report.road} actions={<ButtonLink variant="secondary" to={paths.photoReport}>All reports</ButtonLink>}>
      <div className="grid gap-6 lg:grid-cols-2">
        <figure className="space-y-2">
          <RoadPicture damaged className="w-full rounded-lg" />
          <figcaption className="text-sm text-muted">Drawing in place of the photo, {formatDate(report.takenOn)}.</figcaption>
        </figure>
        <Panel title={report.status === 'draft' ? 'Draft, not yet checked' : 'Confirmed report'} className="space-y-4">
          {editing ? (
            <div className="space-y-4">
              <Field label="Defect"><Input value={report.defect} onChange={set('defect')} /></Field>
              <Field label="Severity">
                <Select value={report.severity} onChange={(e) => setReport({ ...report, severity: e.target.value as Condition })}>
                  {conditions.map((c) => <option key={c} value={c}>{conditionLabel[c]}</option>)}
                </Select>
              </Field>
              <Field label="Position"><Input value={report.position} onChange={set('position')} /></Field>
              <Field label="Description"><TextArea value={report.description} onChange={set('description')} /></Field>
            </div>
          ) : (
            <>
              <Facts items={[['Defect', report.defect], ['Severity', <ConditionBadge key="s" condition={report.severity} />], ['Position', report.position]]} />
              <p>{report.description}</p>
            </>
          )}
          {error && <ErrorMessage message={error} />}
          {report.status === 'draft' && (
            <div className="flex flex-wrap gap-2">
              <Button onClick={confirm}>Confirm report</Button>
              <Button variant="secondary" onClick={() => setEditing(!editing)}>{editing ? 'Done editing' : 'Edit'}</Button>
            </div>
          )}
          <SampleNote>The draft text is a sample. A staff member must check every real draft.</SampleNote>
        </Panel>
      </div>
    </Page>
  )
}
