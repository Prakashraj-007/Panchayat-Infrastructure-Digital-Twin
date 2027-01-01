import { useState } from 'react'
import { Boxes, CalendarClock, ChevronRight, ClipboardList, Copy, FilePlus2, Hammer, ImageOff, ListTodo, ShieldAlert, TriangleAlert, UserCheck, Wrench, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router'
import { ButtonLink, Loaded, Panel } from '@/shared/components/ui'
import { useApi } from '@/shared/hooks/useApi'
import { roleArea } from '@/shared/labels'
import { paths } from '@/shared/paths'
import { useRole } from '@/shared/role'
import { sceneAt } from '@/shared/scenes/scenes'
import type { Role } from '@/shared/types'
import { getArea } from '@/shared/session'
import { getSummary, type DashboardSummary } from '../api'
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

const alertIcon: Record<DashboardSummary['alerts'][number]['kind'], LucideIcon> = {
  critical: TriangleAlert, requests: FilePlus2, approval: UserCheck, overdue: CalendarClock,
  tasks: ListTodo, photos: ImageOff, duplicates: Copy, warranties: ShieldAlert,
}

/** The area's name over the Kanniyakumari scene for this time of day. */
function Banner({ role }: { role: Role }) {
  const [scene] = useState(() => sceneAt(new Date()))
  return (
    <header className="relative overflow-hidden bg-brand-dark text-white">
      {/* On large screens the picture is sized by its height, so the whole statue shows at any width. */}
      <img src={scene.banner} alt="" className="absolute inset-y-0 right-0 h-full w-full max-w-none object-cover object-[75%_50%] md:w-auto md:mask-l-from-55% md:mask-l-to-100%" />
      <div className="absolute inset-0 bg-linear-to-r from-brand-dark/90 via-brand-dark/55 to-transparent md:from-brand-dark md:via-brand-dark/30" />
      <div className="relative mx-auto w-full max-w-6xl px-4 pt-7 pb-20 md:px-8 md:pt-10 md:pb-24">
        <p className="font-medium text-white/90">{scene.greeting}</p>
        <h1 className="text-[2rem] leading-tight font-bold md:text-5xl">{getArea() ?? roleArea[role]}</h1>
        <p className="mt-1 mb-4 text-white/90">What needs attention today.</p>
        <ButtonLink variant="secondary" to={nextStep[role].path}>{nextStep[role].label} <ChevronRight size={18} aria-hidden /></ButtonLink>
      </div>
    </header>
  )
}

export function DashboardPage() {
  const role = useRole().role ?? 'field'
  const result = useApi(role, () => getSummary(role))
  return (
    <>
      <Banner role={role} />
      <div className="relative mx-auto -mt-12 w-full max-w-6xl px-4 pb-8 md:px-8">
        <Loaded result={result}>
          {({ counts, byType, alerts, recent, expenditure, areas }) => (
            <div className="space-y-6">
              <dl className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
                {([['Assets', counts.assets, paths.assets, Boxes], ['Need repair', counts.needRepair, listPath('need-repair'), Wrench], ['Open works', counts.openWorks, listPath('open-works'), Hammer], ['Warranties ending in 60 days', counts.warrantiesEnding, listPath('warranties'), ClipboardList]] as const).map(([label, value, path, Icon]) => (
                  <div key={label} className="card relative flex flex-col-reverse justify-end p-4 shadow-md transition-colors hover:border-brand hover:text-brand md:p-5">
                    <span aria-hidden className="absolute top-4 right-4 grid size-10 place-items-center rounded-md bg-brand-soft text-brand"><Icon size={20} /></span>
                    <dt className="text-sm text-muted">{label}</dt>
                    <dd className="font-display text-[2.5rem] leading-none font-bold"><Link to={path} aria-label={`${label}: ${value}. Open the list`} className="after:absolute after:inset-0">{value}</Link></dd>
                  </div>
                ))}
              </dl>
              <div className="grid items-start gap-6 lg:grid-cols-2">
                <Panel title="Alerts">
                  {alerts.length === 0 && <p className="text-muted">No alerts for this area.</p>}
                  <ul className="divide-y divide-line">
                    {alerts.map((a) => {
                      const Icon = alertIcon[a.kind]
                      return (
                        <li key={a.kind}>
                          <Link to={alertInfo[a.kind].path} className="flex items-center gap-3 py-2.5 hover:text-brand">
                            <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-md bg-brand-soft text-brand"><Icon size={18} /></span>
                            <span className="min-w-0 flex-1 font-semibold">{alertInfo[a.kind].text(a.count)}</span>
                            <ChevronRight size={18} className="shrink-0 text-muted" aria-hidden />
                          </Link>
                        </li>
                      )
                    })}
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
      </div>
    </>
  )
}
