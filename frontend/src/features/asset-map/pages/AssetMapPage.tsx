import { FileUp, Plus, SlidersHorizontal } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { Button, ButtonLink, cx, Loaded } from '@/shared/components/ui'
import { useApi } from '@/shared/hooks/useApi'
import { ConditionKey } from '@/shared/map/ConditionKey'
import { MapContainer } from '@/shared/map/MapContainer'
import { paths } from '@/shared/paths'
import { useRole } from '@/shared/role'
import { getAssets, type MapAsset } from '../api'
import { Condition } from '../components/Condition'
import { MapFilters, matches, noFilters } from '../components/MapFilters'
import { SelectedAsset } from '../components/SelectedAsset'
import { corners, shapeLayer, SHAPES } from '../components/shapes'
import { useExtraLayers } from '../components/useExtraLayers'

export function AssetMapPage() {
  return <Loaded result={useApi('assets', getAssets)}>{(assets) => <AssetMap assets={assets} />}</Loaded>
}

function AssetMap({ assets: loaded }: { assets: MapAsset[] }) {
  const [params] = useSearchParams() // the dashboard opens this map with ?waiting=1
  const { role } = useRole()
  const [approved, setApproved] = useState<string[]>([])
  const assets = useMemo(() => loaded.map((a) => (approved.includes(a.id) ? { ...a, verified: true } : a)), [loaded, approved])
  const [filters, setFilters] = useState({ ...noFilters, waiting: params.get('waiting') === '1' })
  const [selected, setSelected] = useState<string | null>(null)
  const [showFilters, setShowFilters] = useState(false)
  const extra = useExtraLayers()
  const shown = useMemo(() => assets.filter((a) => matches(a, filters)), [assets, filters])
  const fitTo = useMemo(() => shown.flatMap((a) => corners(a.geometry)), [shown])
  const layers = useMemo(() => [shapeLayer(shown), ...extra.layers], [shown, extra.layers])
  const open = shown.find((a) => a.id === selected) ?? null

  return (
    <div className="flex h-full flex-col md:flex-row">
      <h1 className="sr-only">Asset map</h1>
      <aside className="flex shrink-0 flex-col gap-4 border-line bg-white p-4 max-md:max-h-[60%] max-md:overflow-y-auto max-md:border-b md:w-80 md:overflow-y-auto md:border-r">
        <div className="flex gap-2">
          <ButtonLink to={paths.addAsset} className="flex-1"><Plus size={18} aria-hidden /> Add asset</ButtonLink>
          <Button variant="secondary" className="flex-1 md:hidden" aria-expanded={showFilters} onClick={() => setShowFilters(!showFilters)}>
            <SlidersHorizontal size={18} aria-hidden /> Filters
          </Button>
        </div>
        {role !== 'field' && <ButtonLink to={`${paths.map}/import`} variant="secondary"><FileUp size={18} aria-hidden /> Add many from a file</ButtonLink>}
        <div className={cx('space-y-4', !showFilters && 'max-md:hidden')}>
          <MapFilters assets={assets} value={filters} onChange={setFilters} />
          {extra.definitions.length > 0 && (
            <fieldset>
              <legend className="text-sm font-semibold">Extra layers</legend>
              {extra.definitions.map((d) => (
                <label key={d.id} className="flex min-h-11 cursor-pointer items-center gap-3">
                  <input type="checkbox" className="size-5 accent-brand" checked={extra.on.includes(d.id)} onChange={() => extra.toggle(d.id)} /> {d.label}
                </label>
              ))}
              {extra.error && <p role="alert" className="text-sm text-critical">{extra.error}</p>}
            </fieldset>
          )}
        </div>
        <ConditionKey notInspected />
        <div className="max-md:hidden">
          <div className="flex items-center justify-between text-sm">
            <p aria-live="polite" className="font-semibold">{shown.length} of {assets.length} assets</p>
            <button type="button" className="min-h-11 font-semibold text-brand hover:underline" onClick={() => setFilters(noFilters)}>Clear filters</button>
          </div>
          {shown.length === 0 && <p className="text-sm text-muted">No assets match. Try clearing a filter.</p>}
          <ul className="divide-y divide-line">
            {shown.map((a) => (
              <li key={a.id}>
                <button type="button" onClick={() => setSelected(a.id)} aria-pressed={open === a} className="flex w-full items-center justify-between gap-2 py-2.5 text-left text-sm hover:text-brand aria-pressed:font-semibold aria-pressed:text-brand">
                  {a.name} <Condition value={a.condition} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      </aside>
      <MapContainer className="min-h-0 flex-1" pins={shown} layers={layers} fitTo={fitTo} selectedId={open?.id} onPinClick={(a) => setSelected(a.id)}
        onLayerClick={(layer, { id }) => { if (layer === SHAPES) setSelected(String(id)) }}>
        {open && <SelectedAsset key={open.id} asset={open} onClose={() => setSelected(null)} onApproved={() => { setApproved((ids) => [...ids, open.id]); extra.reload() }} />}
      </MapContainer>
    </div>
  )
}
