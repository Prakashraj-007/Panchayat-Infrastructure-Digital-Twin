import { LocateFixed } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { useNotSaved } from '@/shared/components/Toast'
import { Button, ButtonLink, Field, Input, Page, Panel, Select } from '@/shared/components/ui'
import { assetTypeLabel, assetTypes, conditionLabel, conditions } from '@/shared/labels'
import { MapContainer } from '@/shared/map/MapContainer'
import { paths } from '@/shared/paths'
import type { AssetType, Condition, LngLat, MapLayer } from '@/shared/types'
import { addAsset } from '../api'

export function AddAssetPage() {
  const [position, setPosition] = useState<LngLat | null>(null)
  const [message, setMessage] = useState('')
  const notSaved = useNotSaved()
  const navigate = useNavigate()

  const layers = useMemo<MapLayer[]>(() => position ? [{
    id: 'new-asset',
    data: { type: 'FeatureCollection', features: [{ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: position } }] },
    styles: [{ type: 'circle', paint: { 'circle-radius': 10, 'circle-color': '#0f5f60', 'circle-stroke-color': '#fff', 'circle-stroke-width': 3 } }],
  }] : [], [position])

  function useGps() {
    if (!navigator.geolocation) return setMessage('This device has no GPS. Tap the map instead.')
    setMessage('Finding your position…')
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setPosition([coords.longitude, coords.latitude])
        setMessage(`Position found, accurate to about ${Math.round(coords.accuracy)} m.`)
      },
      () => setMessage('Position not available. Allow location access, or tap the map.'),
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!position) return setMessage('Set the position first: use GPS or tap the map.')
    const form = new FormData(e.currentTarget)
    try {
      await addAsset({
        name: String(form.get('name')),
        type: form.get('type') as AssetType,
        condition: form.get('condition') as Condition,
        panchayat: String(form.get('panchayat')),
        lng: position[0],
        lat: position[1],
      })
      notSaved('The new asset was not added.')
      navigate(paths.map)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'The asset could not be sent.')
    }
  }

  return (
    <Page title="Add asset" intro="Stand next to the asset, set its position, then fill in the basics.">
      <form onSubmit={submit} className="grid gap-6 lg:grid-cols-2">
        <Panel title="Position">
          <Button variant="secondary" onClick={useGps} className="w-full"><LocateFixed size={18} aria-hidden /> Use my GPS position</Button>
          <p role="status" className="my-3 min-h-6 text-sm text-muted">{message || 'Or tap the map to place it.'}</p>
          <MapContainer className="h-72 rounded-md" layers={layers} fitTo={position ? [position] : undefined} onMapClick={setPosition} />
          <p className="mt-2 text-sm tabular-nums">{position ? `${position[1].toFixed(5)} N, ${position[0].toFixed(5)} E` : 'No position yet'}</p>
        </Panel>
        <Panel title="Basics" className="space-y-4">
          <Field label="Asset name"><Input name="name" required placeholder="Example: Market street drain" /></Field>
          <Field label="Type"><Select name="type">{assetTypes.map((t) => <option key={t} value={t}>{assetTypeLabel[t]}</option>)}</Select></Field>
          <Field label="Condition"><Select name="condition">{conditions.map((c) => <option key={c} value={c}>{conditionLabel[c]}</option>)}</Select></Field>
          <Field label="Panchayat"><Input name="panchayat" required defaultValue="Rajakkamangalam" /></Field>
          <div className="flex flex-wrap gap-2 pt-2">
            <Button type="submit">Add asset</Button>
            <ButtonLink to={paths.map} variant="secondary">Cancel</ButtonLink>
          </div>
        </Panel>
      </form>
    </Page>
  )
}
