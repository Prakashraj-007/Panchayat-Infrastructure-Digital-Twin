import { ButtonLink, Panel } from '@/shared/components/ui'
import { paths } from '@/shared/paths'
import { useRole } from '@/shared/role'
import type { Passport } from '../api'
import { AddRepair } from './AddRepair'
import { OpenRepair } from './OpenRepair'

export function Repairs({ passport, onSaved }: { passport: Passport; onSaved: () => void }) {
  const officer = useRole().role !== 'field'
  const open = passport.works.filter((w) => w.status !== 'completed')
  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <Panel title="Open repairs" aside={<ButtonLink variant="secondary" to={paths.repairRequests}>Repair requests</ButtonLink>}>
        {open.length === 0 && <p className="text-muted">No open repairs.</p>}
        <ul className="divide-y divide-line">
          {open.map((w) => <OpenRepair key={w.id} work={w} photos={passport.photos.filter((p) => p.workId === w.id)} officer={officer} onSaved={onSaved} />)}
        </ul>
      </Panel>
      {officer && <AddRepair asset={passport.asset} onSaved={onSaved} />}
    </div>
  )
}
