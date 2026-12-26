/** Share of the available points. One colour: the score is not an asset condition. */
export function Meter({ value, max, label }: { value: number; max: number; label: string }) {
  return (
    <div role="img" aria-label={`${label}: ${value} of ${max}`} className="h-2 overflow-hidden rounded-full bg-brand-soft">
      <div className="h-full rounded-full bg-brand" style={{ width: `${(value / max) * 100}%` }} />
    </div>
  )
}
