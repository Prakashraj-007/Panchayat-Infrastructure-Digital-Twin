import { useEffect, useState } from 'react'
import { Field, Panel, Select } from '@/shared/components/ui'
import type { RoadPart } from '../api'
import { nearestPart } from '../nearestPart'

/** For a split road: which 200 m is inspected. The photo's position chooses it; before a photo, GPS suggests one. */
export function PartPicker({ roadId, parts, value, disabled, fromPhoto, onChange }: {
  roadId: string
  parts: RoadPart[]
  value: string
  disabled: boolean
  /** What the newest photo's position says. Empty before a photo. */
  fromPhoto: string
  onChange: (id: string) => void
}) {
  const [near, setNear] = useState<ReturnType<typeof nearestPart>>(null)
  useEffect(() => {
    let current = true
    navigator.geolocation?.getCurrentPosition(
      ({ coords }) => current && setNear(nearestPart([coords.longitude, coords.latitude], parts)),
      () => null,
      { enableHighAccuracy: true, timeout: 10_000 },
    )
    return () => {
      current = false
    }
  }, [parts])

  return (
    <Panel title="Which part of the road?" className="space-y-3">
      {fromPhoto && <p role="status" className="rounded-md bg-brand-soft p-3 text-sm text-brand-dark">{fromPhoto}</p>}
      {near && !fromPhoto && (
        <p className="text-sm">
          {near.metres <= 100
            ? <>GPS puts you nearest to <b>{near.part.name}</b>.</>
            : <>You are about {near.metres} m from this road. Check that it is the right one.</>}
          {near.metres <= 100 && value !== near.part.id && !disabled && (
            <button type="button" onClick={() => onChange(near.part.id)} className="ml-2 min-h-11 font-semibold text-brand underline">Use this part</button>
          )}
        </p>
      )}
      <Field label="Part you are inspecting">
        <Select required value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)}>
          <option value="">Choose a part</option>
          {parts.map((part) => <option key={part.id} value={part.id}>{part.name}</option>)}
          <option value={roadId}>The whole road</option>
        </Select>
      </Field>
    </Panel>
  )
}
