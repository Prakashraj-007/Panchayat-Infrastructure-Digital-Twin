import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useNotSaved } from '@/shared/components/Toast'
import { Button, ButtonLink, ErrorMessage, Loaded, Page, Panel, SampleNote } from '@/shared/components/ui'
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
  const decide = (decision: Decision) => sendDecision(id, decision).then(() => {
    notSaved('Your decision was not recorded.')
    navigate(paths.evidence)
  }, (e: Error) => setError(e.message))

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
              {error && <ErrorMessage message={error} />}
              <div className="my-5 flex flex-wrap gap-2">
                <Button onClick={() => decide('accept')}>Accept evidence</Button>
                <Button variant="secondary" onClick={() => decide('ask-for-more')}>Ask for more</Button>
              </div>
              <SampleNote>Points are samples. The scoring rules are not final.</SampleNote>
            </Panel>
          </div>
        </Page>
      )}
    </Loaded>
  )
}
