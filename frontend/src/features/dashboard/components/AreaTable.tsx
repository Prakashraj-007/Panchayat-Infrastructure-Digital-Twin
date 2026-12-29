import type { AreaRow } from '../api'

export function AreaTable({ rows, heading }: { rows: AreaRow[]; heading: string }) {
  return (
    <table className="w-full text-left">
      <thead className="text-sm text-muted">
        <tr>{[heading, 'Assets', 'Need repair', 'Open works', 'Overdue inspections'].map((h, i) => <th key={h} scope="col" className={`pb-2 align-bottom font-medium ${i ? 'pl-2 text-right' : ''}`}>{h}</th>)}</tr>
      </thead>
      <tbody className="divide-y divide-line border-t border-line">
        {rows.map((r) => (
          <tr key={r.name}>
            <th scope="row" className="py-2.5 font-semibold wrap-anywhere">{r.name}</th>
            {[r.assets, r.needRepair, r.openWorks, r.overdue].map((n, i) => <td key={i} className="pl-2 text-right tabular-nums">{n}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
