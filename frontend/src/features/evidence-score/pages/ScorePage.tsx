import { useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useNotSaved } from '@/shared/components/Toast'
import { Button, ButtonLink, Field, Loaded, Page, Panel, SampleNote, TextArea } from '@/shared/components/ui'
import { useApi } from '@/shared/hooks/useApi'
import { paths } from '@/shared/paths'
import { getEvidence, sendDecision, type Decision } from '../api'
import { BeforeAfter } from '../components/BeforeAfter'
import { Meter } from '../components/Meter'

export function ScorePage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const notSaved = useNotSaved()
  const [error, setError] = useState('')
  function decide(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const decision = (e.nativeEvent as SubmitEvent).submitter?.getAttribute('value') as Decision
    const reason = String(new FormData(e.currentTarget).get('reason')).trim()
    if (!reason) return setError('Write a reason for your decision.')
    setError('')
    sendDecision(id, decision, reason).then(() => {
      notSaved('Your decision was not recorded.')
      navigate(paths.evidence)
    }, (failure: Error) => setError(failure.message))
  }

  return (
    <Loaded result={useApi(id, () => getEvidence(id))}>
      {(item) => (
        <Page title={item.work} intro={item.assetName} actions={<ButtonLink variant="secondary" to={paths.asset(item.assetId)}>Open passport</ButtonLink>}>
          <div className="grid gap-6 lg:grid-cols-2">
            <Panel title="Before and after"><BeforeAfter /></Panel>
            <Panel title="Why this score" aside={<p className="text-2xl font-bold tabular-nums">{item.score} <span className="text-base font-normal text-muted">of 100</span></p>}>
              <ul className="space-y-4">
                {item.reasons.map((r) => (
                  <li key={r.label} className="space-y-1">
                    <p className="flex justify-between gap-3 font-semibold">{r.label} <span className="tabular-nums">{r.points}/{r.maxPoints}</span></p>
                    <Meter value={r.points} max={r.maxPoints} label={r.label} />
                    <p className="text-sm text-muted">{r.detail}</p>
                  </li>
                ))}
              </ul>
              <form key={item.id} onSubmit={decide} className="my-5 space-y-3">
                <Field label="Reason for your decision (required)"><TextArea name="reason" required /></Field>
                {error && <p role="alert" className="text-sm font-semibold text-critical">{error}</p>}
                <div className="flex flex-wrap gap-2">
                  <Button type="submit" value="accept">Accept evidence</Button>
                  <Button type="submit" value="reject" variant="secondary">Reject evidence</Button>
                </div>
              </form>
              <SampleNote>Points are samples. The scoring rules are not final.</SampleNote>
            </Panel>
          </div>
        </Page>
      )}
    </Loaded>
  )
}
