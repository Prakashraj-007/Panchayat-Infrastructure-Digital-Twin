import { Link } from 'react-router'
import { ConditionBadge } from '@/shared/components/ui'
import { formatDate } from '@/shared/format'
import { paths } from '@/shared/paths'
import type { Report } from '../api'
import { summary } from '../defects'

export function ReportList({ reports }: { reports: Report[] }) {
  if (!reports.length) return <p className="text-muted">No reports yet. Add a road photo to make the first one.</p>
  return (
    <ul className="divide-y divide-line">
      {reports.map((r) => (
        <li key={r.id}>
          <Link to={`${paths.photoReport}/${encodeURIComponent(r.id)}`} className="flex items-center justify-between gap-3 py-3 hover:text-brand">
            <span className="min-w-0">
              <span className="block font-semibold">{r.road}</span>
              <span className="block text-sm">{summary(r.defects)}</span>
              <span className="block text-sm text-muted">{formatDate(r.takenOn)}. {r.status === 'draft' ? 'Waiting for staff check.' : 'Confirmed by staff.'}</span>
            </span>
            {r.condition ? <ConditionBadge condition={r.condition} /> : <span className="whitespace-nowrap text-sm text-muted">Not decided</span>}
          </Link>
        </li>
      ))}
    </ul>
  )
}
