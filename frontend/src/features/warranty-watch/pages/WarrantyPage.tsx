import { useState } from 'react'
import { useNotSaved } from '@/shared/components/Toast'
import { ErrorMessage, Loaded, Page } from '@/shared/components/ui'
import { useApi } from '@/shared/hooks/useApi'
import { getWarranties, scheduleInspection } from '../api'
import { WarrantyRow } from '../components/WarrantyRow'

export function WarrantyPage() {
  const notSaved = useNotSaved()
  const [error, setError] = useState('')
  const inspect = (id: string) => scheduleInspection(id).then(() => notSaved('No inspection was planned.'), (e: Error) => setError(e.message))
  return (
    <Page title="Warranty watch" intro="Warranties that ended recently or end within 60 days. Inspect before the date passes, so defects can still be claimed.">
      {error && <ErrorMessage message={error} />}
      <Loaded result={useApi('warranties', getWarranties)}>
        {(list) => (
          <ul className="divide-y divide-line rounded-lg border border-line bg-white">
            {list.map((w) => <WarrantyRow key={w.assetId} warranty={w} onInspect={() => inspect(w.assetId)} />)}
          </ul>
        )}
      </Loaded>
    </Page>
  )
}
