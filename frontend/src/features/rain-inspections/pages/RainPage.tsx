import { CloudRain, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { useNotSaved } from '@/shared/components/Toast'
import { Button, ErrorMessage, Page, Panel, SampleNote } from '@/shared/components/ui'
import { finishInspection, getRainPlan, type RainPlan } from '../api'
import { InspectionCard } from '../components/InspectionCard'

export function RainPage() {
  const [plan, setPlan] = useState<RainPlan | null>(null)
  const [error, setError] = useState('')
  const notSaved = useNotSaved()
  const failed = (e: Error) => setError(e.message)

  return (
    <Page title="Rain inspections" intro="After heavy rain, the assets most at risk should be visited first.">
      <Panel className="space-y-4">
        <p role="status" className="text-lg">
          {plan ? <><strong>Simulated heavy rain:</strong> {plan.rainfallMm} mm in {plan.hours} hours. {plan.inspections.length} assets to inspect.</> : 'No rain alert right now.'}
        </p>
        {plan
          ? <Button variant="secondary" onClick={() => setPlan(null)}><RotateCcw size={18} aria-hidden /> Clear simulation</Button>
          : <Button onClick={() => { setError(''); getRainPlan().then(setPlan, failed) }}><CloudRain size={18} aria-hidden /> Simulate heavy rain</Button>}
        {error && <ErrorMessage message={error} />}
        <SampleNote>This is not a weather forecast. The rainfall and asset list are samples.</SampleNote>
      </Panel>
      {plan && (
        <div className="divide-y divide-line rounded-lg border border-line bg-white">
          {plan.inspections.map((i) => (
            <InspectionCard key={i.asset.id} inspection={i} onFinish={() => finishInspection(i.asset.id).then(() => notSaved('The inspection was not recorded.'), failed)} />
          ))}
        </div>
      )}
    </Page>
  )
}
