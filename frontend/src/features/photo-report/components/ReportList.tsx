import { Link } from 'react-router'
import { ConditionBadge } from '@/shared/components/ui'
import { formatDate } from '@/shared/format'
import { paths } from '@/shared/paths'
import type { DraftReport } from '../api'

export function ReportList({ reports }: { reports: DraftReport[] }) {
  return (
    <ul className="divide-y divide-line">
      {reports.map((r) => (
        <li key={r.id}>
          <Link to={`${paths.photoReport}/${r.id}`} className="flex items-center justify-between gap-3 py-3 hover:text-brand">
            <span>
              <span className="block font-semibold">{r.defect}, {r.road}</span>
              <span className="block text-sm text-muted">{formatDate(r.takenOn)}. {r.status === 'draft' ? 'Waiting for staff check.' : 'Confirmed by staff.'}</span>
            </span>
            <ConditionBadge condition={r.severity} />
          </Link>
        </li>
      ))}
    </ul>
  )
}
