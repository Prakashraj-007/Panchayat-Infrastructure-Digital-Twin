import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useNotSaved } from '@/shared/components/Toast'
import { ActionError, Button, ButtonLink, ConditionBadge, Facts, Field, Loaded, Page, Panel, SampleNote, Select, TextArea } from '@/shared/components/ui'
import { formatDate } from '@/shared/format'
import { useApi } from '@/shared/hooks/useApi'
import { conditionLabel, conditions } from '@/shared/labels'
import { paths } from '@/shared/paths'
import type { Condition } from '@/shared/types'
import { confirmReport, getReport, usesSampleData, type Box, type DefectKind, type Report } from '../api'
import { DefectList } from '../components/DefectList'
import { MarkedPhoto } from '../components/MarkedPhoto'

export function ReviewDraftPage() {
  const { id = '' } = useParams()
  return <Loaded result={useApi(id, () => getReport(id))}>{(report) => <Review key={report.id} report={report} />}</Loaded>
}

function Review({ report }: { report: Report }) {
  const [defects, setDefects] = useState(report.defects)
  const [marking, setMarking] = useState<DefectKind | null>(null)
  const [condition, setCondition] = useState<Condition | ''>(report.condition ?? '')
  const [notes, setNotes] = useState(report.notes)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const notSaved = useNotSaved()
  const navigate = useNavigate()
  const isDraft = report.status === 'draft'

  function addMarked(box: Box) {
    if (!marking) return
    setDefects([...defects, { kind: marking, confidence: null, box }])
    setMarking(null)
  }

  function confirm() {
    if (!condition) return
    setSending(true)
    setError('')
    confirmReport(report.id, { defects, condition, notes }).then(
      ({ saved }) => {
        if (saved) return navigate(paths.photoReport)
        notSaved('The report is still a draft.')
        setSending(false)
      },
      (e: Error) => {
        setError(e.message)
        setSending(false)
      },
    )
  }

  return (
    <Page title={report.road} intro={`Photo report, ${formatDate(report.takenOn)}`} actions={<ButtonLink variant="secondary" to={paths.photoReport}>All reports</ButtonLink>}>
      <div className="grid gap-6 lg:grid-cols-2">
        <MarkedPhoto report={report} defects={defects} marking={marking} onMark={addMarked} onCancel={() => setMarking(null)} />
        <Panel title={isDraft ? 'Draft, not yet checked' : 'Confirmed report'} className="space-y-4">
          {isDraft ? (
            <>
              {report.found.length > 0 && <SampleNote>The AI marks and condition are only a suggestion. Correct them before you confirm.</SampleNote>}
              <DefectList defects={defects} onChange={setDefects} onMark={report.photoUrl || usesSampleData ? setMarking : undefined} />
              <Field label="Condition">
                <Select required value={condition} onChange={(e) => setCondition(e.target.value as Condition)}>
                  <option value="" disabled>Choose the condition</option>
                  {conditions.map((c) => <option key={c} value={c}>{conditionLabel[c]}</option>)}
                </Select>
              </Field>
              <Field label="Note (optional)"><TextArea maxLength={2000} value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
              <ActionError message={error} />
              <Button className="w-full" disabled={!condition || sending} onClick={confirm}>{sending ? 'Confirming…' : 'Confirm report'}</Button>
            </>
          ) : (
            <>
              <Facts items={[['Condition', report.condition ? <ConditionBadge key="c" condition={report.condition} /> : 'Not decided'], ['Road ID', report.assetId]]} />
              <DefectList defects={report.defects} />
              {report.notes && <p className="whitespace-pre-line">{report.notes}</p>}
            </>
          )}
          {usesSampleData && <SampleNote>Sample data. Nothing you change here is saved.</SampleNote>}
        </Panel>
      </div>
    </Page>
  )
}
