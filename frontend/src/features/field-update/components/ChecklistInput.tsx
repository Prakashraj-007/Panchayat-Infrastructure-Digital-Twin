export function ChecklistInput({
  items,
  legend,
  values,
  onChange,
}: {
  items: string[]
  legend: string
  values: Record<string, boolean>
  onChange: (item: string, checked: boolean) => void
}) {
  const doneCount = items.filter((item) => Boolean(values[item])).length
  return (
    <fieldset>
      <legend className="mb-1 text-sm font-semibold">
        {legend} <span className="font-normal text-muted">({doneCount} of {items.length} done)</span>
      </legend>
      <div className="divide-y divide-line">
        {items.map((item) => (
          <label key={item} className="flex min-h-11 cursor-pointer items-center gap-3 py-2">
            <input
              type="checkbox"
              checked={Boolean(values[item])}
              onChange={(e) => onChange(item, e.target.checked)}
              className="size-5 shrink-0 accent-brand"
            />
            {item}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
