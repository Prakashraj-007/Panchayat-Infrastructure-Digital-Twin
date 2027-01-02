import { ChevronRight, LocateFixed } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { AssetTypeTag, Button, ConditionBadge, ErrorMessage, Loaded, Loading, Page, SampleNote } from '@/shared/components/ui'
import { useApi } from '@/shared/hooks/useApi'
import { paths } from '@/shared/paths'
import { getNearby, usingMock } from '../api'
import { ConnectionStatus } from '../components/ConnectionStatus'
import { TaskList } from '../components/TaskList'

interface LocationState {
  lat: number
  lng: number
  attempt: number
}

function formatDistance(distanceM: number) {
  return distanceM >= 1000 ? `${(distanceM / 1000).toFixed(1)} km` : `${distanceM} m`
}

function NearbyList({ lat, lng, attempt }: LocationState) {
  const result = useApi(`nearby:${lat},${lng}:${attempt}`, () => getNearby(lat, lng))
  return (
    <Loaded result={result}>
      {(list) =>
        list.length === 0 ? (
          <p className="rounded-lg border border-line bg-white p-4 text-muted">No active assets found in your area.</p>
        ) : (
          <ul className="divide-y divide-line rounded-lg border border-line bg-white">
            {list.map(({ asset, distanceM }) => (
              <li key={asset.id}>
                <Link to={paths.fieldUpdateForm(asset.id)} className="flex items-center gap-3 p-4 hover:bg-paper">
                  <span className="min-w-16 shrink-0 text-lg font-bold tabular-nums">{formatDistance(distanceM)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{asset.name}</span>
                    <span className="mt-1 flex flex-wrap items-center gap-3">
                      <AssetTypeTag type={asset.type} />
                      {asset.condition ? (
                        <ConditionBadge condition={asset.condition} />
                      ) : (
                        <span className="text-sm text-muted">Not inspected</span>
                      )}
                    </span>
                  </span>
                  <ChevronRight size={20} className="shrink-0 text-muted" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        )
      }
    </Loaded>
  )
}

export function NearbyPage() {
  const supported = typeof navigator !== 'undefined' && Boolean(navigator.geolocation)
  const [location, setLocation] = useState<LocationState | null>(null)
  const [locationError, setLocationError] = useState('')
  const [request, setRequest] = useState(1)
  const [locating, setLocating] = useState(!usingMock && supported)

  useEffect(() => {
    if (usingMock || !supported) return
    let current = true
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (!current) return
        setLocation({ lat: coords.latitude, lng: coords.longitude, attempt: request })
        setLocating(false)
      },
      () => {
        if (!current) return
        setLocationError('Your position is not available. Allow location access and try again.')
        setLocating(false)
      },
      { enableHighAccuracy: true, timeout: 10000 },
    )
    return () => {
      current = false
    }
  }, [request, supported])

  function refreshLocation() {
    if (!supported) return
    setLocating(true)
    setLocationError('')
    setRequest((n) => n + 1)
  }

  const actions = usingMock ? undefined : (
    <Button variant="secondary" onClick={refreshLocation} disabled={locating || !supported}>
      <LocateFixed size={18} aria-hidden /> {locating ? 'Finding position…' : 'Refresh location'}
    </Button>
  )

  return (
    <Page title="Field update" intro="Choose a task or an asset in front of you." actions={actions}>
      <ConnectionStatus />
      {!usingMock && <TaskList />}
      {usingMock ? (
        <>
          <NearbyList lat={0} lng={0} attempt={0} />
          <SampleNote>Distances are samples. They do not use this device’s position yet.</SampleNote>
        </>
      ) : !supported ? (
        <ErrorMessage message="This device does not support GPS location." />
      ) : locationError ? (
        <div className="space-y-3">
          <ErrorMessage message={locationError} />
          <Button variant="secondary" onClick={refreshLocation} disabled={locating}>Try again</Button>
        </div>
      ) : location ? (
        <NearbyList {...location} />
      ) : (
        <Loading label="Finding your position…" />
      )}
    </Page>
  )
}
