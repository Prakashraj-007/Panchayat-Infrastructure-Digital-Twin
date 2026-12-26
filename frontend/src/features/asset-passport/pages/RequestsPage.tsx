import { useState } from 'react'
import { Link } from 'react-router'
import { AssetTypeTag, Button, ButtonLink, Loaded, Page, Panel } from '@/shared/components/ui'
import { formatDate } from '@/shared/format'
import { useApi } from '@/shared/hooks/useApi'
import { conditionLabel } from '@/shared/labels'
import { paths } from '@/shared/paths'
import { useRole } from '@/shared/role'
import { getRequests, type RepairRequest } from '../api'
import { DecideRequest } from '../components/DecideRequest'
import { requestLabel } from '../components/labels'
import { Photos } from '../components/Photos'

export function RequestsPage() {
  const officer = useRole().role !== 'field'
  const [version, setVersion] = useState(0)
  const [openId, setOpenId] = useState('')
  const result = useApi(`requests:${version}`, getRequests)

  const item = (r: RepairRequest) => (
    <li key={r.id} className="space-y-3 py-4 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-semibold">{r.description}</p>
          <p className="text-sm"><Link to={paths.asset(r.assetId)} className="font-semibold text-brand hover:underline">{r.assetName}</Link></p>
          <AssetTypeTag type={r.assetType} />
          <p className="text-sm text-muted">Severity: {conditionLabel[r.severity]}. Requested {formatDate(r.requestedOn)} by {r.requestedBy}.</p>
          {r.decidedOn && <p className="text-sm">{requestLabel[r.status]} {formatDate(r.decidedOn)}.{r.decisionReason && ` ${r.decisionReason}`}</p>}
        </div>
        {officer && r.status === 'requested' && (
          <Button variant="secondary" aria-expanded={openId === r.id} onClick={() => setOpenId(openId === r.id ? '' : r.id)}>{openId === r.id ? 'Cancel' : 'Decide'}</Button>
        )}
      </div>
      <Photos photos={r.photos} />
      {openId === r.id && <DecideRequest request={r} onSaved={() => { setOpenId(''); setVersion((v) => v + 1) }} />}
    </li>
  )

  return (
    <Page title="Repair requests" intro="Repairs asked for by field staff. An officer approves or rejects each one." actions={<ButtonLink variant="secondary" to={paths.assets}>All assets</ButtonLink>}>
      <Loaded result={result}>
        {(requests) => {
          const waiting = requests.filter((r) => r.status === 'requested')
          const decided = requests.filter((r) => r.status !== 'requested')
          return (
            <div className="space-y-6">
              <Panel title={`Waiting for a decision (${waiting.length})`}>
                {waiting.length ? <ul className="divide-y divide-line">{waiting.map(item)}</ul> : <p className="text-muted">No requests are waiting.</p>}
              </Panel>
              {decided.length > 0 && <Panel title="Decided"><ul className="divide-y divide-line">{decided.map(item)}</ul></Panel>}
            </div>
          )
        }}
      </Loaded>
    </Page>
  )
}
