import { useState } from 'react'

export function Checklist({ items, legend }: { items: string[]; legend: string }) {
  const [done, setDone] = useState<string[]>([])
  const toggle = (item: string) => setDone((d) => (d.includes(item) ? d.filter((x) => x !== item) : [...d, item]))
  return (
    <fieldset>
      <legend className="mb-1 text-sm font-semibold">
        {legend} <span className="font-normal text-muted">({done.length} of {items.length} done)</span>
      </legend>
      <div className="divide-y divide-line">
        {items.map((item) => (
          <label key={item} className="flex min-h-11 cursor-pointer items-center gap-3 py-2">
            <input type="checkbox" checked={done.includes(item)} onChange={() => toggle(item)} className="size-5 shrink-0 accent-brand" />
            {item}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
