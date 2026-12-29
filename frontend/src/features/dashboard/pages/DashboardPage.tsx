import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { ButtonLink, Loaded, Page, Panel } from '@/shared/components/ui'
import { useApi } from '@/shared/hooks/useApi'
import { roleArea } from '@/shared/labels'
import { paths } from '@/shared/paths'
import { useRole } from '@/shared/role'
import type { Role } from '@/shared/types'
import { getArea } from '@/shared/session'
import { getSummary } from '../api'
import { AreaTable } from '../components/AreaTable'
import { ConditionByType } from '../components/ConditionByType'
import { Expenditure } from '../components/Expenditure'
import { ItemList } from '../components/ItemList'
import { alerts as alertInfo, listPath } from '../components/lists'

const nextStep: Record<Role, { label: string; path: string }> = {
  district: { label: 'See repair priority', path: paths.priority },
  block: { label: 'Review evidence', path: paths.evidence },
  panchayat: { label: 'Check warranties', path: paths.warranty },
  field: { label: 'Start field update', path: paths.fieldUpdate },
}

export function DashboardPage() {
  const role = useRole().role ?? 'field'
  const result = useApi(role, () => getSummary(role))
  return (
    <Page title={getArea() ?? roleArea[role]} intro="What needs attention today." actions={<ButtonLink to={nextStep[role].path}>{nextStep[role].label}</ButtonLink>}>
      <Loaded result={result}>
        {({ counts, byType, alerts, recent, expenditure, areas }) => (
          <div className="space-y-6">
            <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line lg:grid-cols-4">
              {([['Assets', counts.assets, paths.assets], ['Need repair', counts.needRepair, listPath('need-repair')], ['Open works', counts.openWorks, listPath('open-works')], ['Warranties ending in 60 days', counts.warrantiesEnding, listPath('warranties')]] as const).map(([label, value, path]) => (
                <div key={label} className="relative flex flex-col-reverse justify-end bg-white p-4 hover:text-brand md:p-5">
                  <dt className="text-sm text-muted">{label}</dt>
                  <dd className="text-3xl font-bold tracking-tight"><Link to={path} aria-label={`${label}: ${value}. Open the list`} className="after:absolute after:inset-0">{value}</Link></dd>
                </div>
              ))}
            </dl>
            <div className="grid items-start gap-6 lg:grid-cols-2">
              <Panel title="Alerts">
                {alerts.length === 0 && <p className="text-muted">No alerts for this area.</p>}
                <ul className="divide-y divide-line">
                  {alerts.map((a) => (
                    <li key={a.kind}>
                      <Link to={alertInfo[a.kind].path} className="flex items-center justify-between gap-3 py-2.5 hover:text-brand">
                        <span className="font-semibold">{alertInfo[a.kind].text(a.count)}</span>
                        <ChevronRight size={18} className="shrink-0 text-muted" aria-hidden />
                      </Link>
                    </li>
                  ))}
                </ul>
              </Panel>
              <Panel title="Condition by asset type"><ConditionByType rows={byType} /></Panel>
              <Panel title="Recent inspections">{recent.length ? <ItemList items={recent} /> : <p className="text-muted">No inspections yet.</p>}</Panel>
              {expenditure.length > 0 && <Panel title="Cost of completed works" aside={<p className="text-sm text-muted">₹ lakh, this month so far</p>}><Expenditure months={expenditure} /></Panel>}
              {areas.length > 0 && <Panel title={role === 'district' ? 'Blocks' : 'Panchayats'}><AreaTable rows={areas} heading={role === 'district' ? 'Block' : 'Panchayat'} /></Panel>}
            </div>
          </div>
        )}
      </Loaded>
    </Page>
  )
}
