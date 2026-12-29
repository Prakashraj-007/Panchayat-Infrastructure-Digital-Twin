import { Field, Input, Select } from '@/shared/components/ui'
import { assetTypeLabel, assetTypes, conditionLabel, conditions } from '@/shared/labels'
import type { MapAsset } from '../api'

export interface Filters {
  search: string
  type: string
  condition: string
  panchayat: string
  waiting: boolean
}
export const noFilters: Filters = { search: '', type: '', condition: '', panchayat: '', waiting: false }

export function matches(asset: MapAsset, f: Filters) {
  return (
    (!f.waiting || !asset.verified) &&
    (!f.type || asset.type === f.type) &&
    (!f.condition || (asset.condition ?? 'none') === f.condition) &&
    (!f.panchayat || asset.panchayat === f.panchayat) &&
    `${asset.name} ${asset.id}`.toLowerCase().includes(f.search.trim().toLowerCase())
  )
}

export function MapFilters({ assets, value, onChange }: { assets: MapAsset[]; value: Filters; onChange: (f: Filters) => void }) {
  const set = (key: keyof Filters) => (e: { target: { value: string } }) => onChange({ ...value, [key]: e.target.value })
  const waiting = assets.filter((a) => !a.verified).length
  const panchayats = [...new Set(assets.map((a) => a.panchayat))].sort()
  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="col-span-2">
        <Field label="Search"><Input type="search" value={value.search} onChange={set('search')} placeholder="Name or asset ID" /></Field>
        {(waiting > 0 || value.waiting) && (
          <label className="mt-2 flex min-h-11 cursor-pointer items-center gap-3">
            <input type="checkbox" className="size-5 accent-brand" checked={value.waiting} onChange={(e) => onChange({ ...value, waiting: e.target.checked })} /> Waiting for approval ({waiting})
          </label>
        )}
      </div>
      <Field label="Type">
        <Select value={value.type} onChange={set('type')}>
          <option value="">All types</option>
          {assetTypes.map((t) => <option key={t} value={t}>{assetTypeLabel[t]}</option>)}
        </Select>
      </Field>
      <Field label="Condition">
        <Select value={value.condition} onChange={set('condition')}>
          <option value="">All conditions</option>
          {conditions.map((c) => <option key={c} value={c}>{conditionLabel[c]}</option>)}
          <option value="none">Not inspected</option>
        </Select>
      </Field>
      <div className="col-span-2">
        <Field label="Panchayat">
          <Select value={value.panchayat} onChange={set('panchayat')}>
            <option value="">All panchayats</option>
            {panchayats.map((p) => <option key={p}>{p}</option>)}
          </Select>
        </Field>
      </div>
    </div>
  )
}
