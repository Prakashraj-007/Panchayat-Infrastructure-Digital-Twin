import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { ButtonLink, Loaded, Page, Panel } from '@/shared/components/ui'
import { useApi } from '@/shared/hooks/useApi'
import { roleArea } from '@/shared/labels'
import { paths } from '@/shared/paths'
import { useRole } from '@/shared/role'
import type { Role } from '@/shared/types'
import { getSummary } from '../api'
import { AreaTable } from '../components/AreaTable'
import { ConditionByType } from '../components/ConditionByType'
import { Expenditure } from '../components/Expenditure'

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
    <Page title={roleArea[role]} intro="What needs attention today." actions={<ButtonLink to={nextStep[role].path}>{nextStep[role].label}</ButtonLink>}>
      <Loaded result={result}>
        {({ counts, byType, alerts, expenditure, areas }) => (
          <div className="space-y-6">
            <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line lg:grid-cols-4">
              {[['Assets', counts.assets], ['Need repair', counts.needRepair], ['Open works', counts.openWorks], ['Warranties ending in 90 days', counts.warrantiesEnding]].map(([label, value]) => (
                <div key={label} className="flex flex-col-reverse justify-end bg-white p-4 md:p-5">
                  <dt className="text-sm text-muted">{label}</dt>
                  <dd className="text-3xl font-bold tracking-tight">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="grid items-start gap-6 lg:grid-cols-2">
              <Panel title="Alerts">
                {alerts.length === 0 && <p className="text-muted">No alerts for this area.</p>}
                <ul className="divide-y divide-line">
                  {alerts.map((a) => (
                    <li key={a.id}>
                      <Link to={a.path} className="flex items-center justify-between gap-3 py-2.5 hover:text-brand">
                        <span><span className="block font-semibold">{a.title}</span><span className="block text-sm text-muted">{a.detail}</span></span>
                        <ChevronRight size={18} className="shrink-0 text-muted" aria-hidden />
                      </Link>
                    </li>
                  ))}
                </ul>
              </Panel>
              <Panel title="Condition by asset type"><ConditionByType rows={byType} /></Panel>
              {expenditure.length > 0 && <Panel title="Expenditure by month" aside={<p className="text-sm text-muted">₹ lakh, this month so far</p>}><Expenditure months={expenditure} /></Panel>}
              {areas.length > 0 && <Panel title={role === 'district' ? 'Blocks' : 'Panchayats'}><AreaTable rows={areas} heading={role === 'district' ? 'Block' : 'Panchayat'} /></Panel>}
            </div>
          </div>
        )}
      </Loaded>
    </Page>
  )
}
