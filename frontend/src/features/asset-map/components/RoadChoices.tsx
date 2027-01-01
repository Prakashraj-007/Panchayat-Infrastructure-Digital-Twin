import { cx } from '@/shared/components/ui'
import type { Junction, RoadPath } from '../api'

/** The choice to start with: only the crossroads. Side roads are left for the user to pick. */
export const usualCuts = (junctions: Junction[]) => junctions.filter((j) => j.ways >= 4).map((j) => j.index)

/** Save the marked road as one asset, or as separate assets that end at junctions. */
export function RoadChoices({ path, separate, cuts, onSeparate, onToggle }: {
  path: RoadPath
  separate: boolean
  cuts: number[]
  onSeparate: (separate: boolean) => void
  onToggle: (index: number) => void
}) {
  const ends = [0, ...path.junctions.filter((j) => cuts.includes(j.index)).map((j) => j.atM), path.lengthM]
  const lengths = ends.slice(1).map((end, i) => end - ends[i])
  return (
    <fieldset className="mt-3 space-y-2">
      <legend className="mb-1 text-sm font-semibold">Save this road as</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {([[false, 'One asset', 'The whole road together'], [true, 'Separate assets', 'A new asset starts at the junctions you choose']] as const).map(([value, label, hint]) => (
          <label key={label} className={cx('flex cursor-pointer items-start gap-3 rounded-md border p-3', separate === value ? 'border-brand bg-brand-soft' : 'border-line')}>
            <input type="radio" name="save-as" className="mt-0.5 size-5 shrink-0 accent-brand" checked={separate === value} onChange={() => onSeparate(value)} />
            <span><span className="block font-semibold">{label}</span><span className="block text-sm text-muted">{hint}</span></span>
          </label>
        ))}
      </div>
      {separate && (path.junctions.length === 0 ? (
        <p className="text-sm text-muted">No junction was found on this road, so it is saved as one asset.</p>
      ) : (
        <>
          <p className="text-sm text-muted">Tap a white dot on the map, or tick a junction here.</p>
          <ul className="max-h-48 overflow-y-auto rounded-md border border-line px-3">
            {path.junctions.map((j) => (
              <li key={j.index}>
                <label className="flex min-h-11 cursor-pointer items-center gap-3">
                  <input type="checkbox" className="size-5 accent-brand" checked={cuts.includes(j.index)} onChange={() => onToggle(j.index)} />
                  <span className="tabular-nums">At {j.atM.toLocaleString()} m{j.ways >= 4 ? ', crossroads' : j.ways === 3 ? ', side road' : ''}</span>
                </label>
              </li>
            ))}
          </ul>
          <p role="status" className="text-sm font-semibold tabular-nums">
            {lengths.length === 1 ? 'Choose at least one junction.' : `${lengths.length} assets: ${lengths.map((m) => `${m.toLocaleString()} m`).join(', ')}`}
          </p>
        </>
      ))}
    </fieldset>
  )
}
