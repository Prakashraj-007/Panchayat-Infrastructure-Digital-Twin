import { ChevronRight, LocateFixed } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { AssetIcon, Button, ButtonLink, ConditionBadge, Loaded, Loading, Page, Panel, SampleNote } from '@/shared/components/ui'
import { useApi } from '@/shared/hooks/useApi'
import { paths } from '@/shared/paths'
import { getNearby, getTasks, usingMock } from '../api'
import { ConnectionStatus } from '../components/ConnectionStatus'
import { CopyNote } from '../components/CopyNote'
import { DueText, taskLabel } from '../components/TaskText'
import { keepForms, withCopy } from '../copies'

const TASKS_SHOWN = 5
const row = 'flex items-center gap-3 py-3 hover:bg-paper'
const supported = typeof navigator !== 'undefined' && Boolean(navigator.geolocation)

function formatDistance(distanceM: number) {
  return distanceM >= 1000 ? `${(distanceM / 1000).toFixed(1)} km` : `${distanceM} m`
}

async function loadTasks() {
  const opened = await withCopy('tasks', getTasks)
  if (opened.savedAt === null) void keepForms(opened.data.map((t) => t.assetId))
  return opened
}

async function loadNearby(here: GeolocationCoordinates | null) {
  const opened = await withCopy('nearby', () => {
    if (!here && !usingMock) throw new Error('Your position is not available. Allow location for this site, then tap Refresh location.')
    return getNearby(here?.latitude ?? 0, here?.longitude ?? 0)
  })
  if (opened.savedAt === null) void keepForms(opened.data.map((n) => n.asset.id))
  return opened
}

function Tasks() {
  const [all, setAll] = useState(false)
  return (
    <Panel title="Your tasks">
      <Loaded result={useApi('tasks', loadTasks)}>
        {({ data: tasks, savedAt }) => (
          <>
            <CopyNote savedAt={savedAt} />
            {tasks.length === 0 && <p className="text-muted">No open tasks.</p>}
            <ul className="divide-y divide-line">
              {(all ? tasks : tasks.slice(0, TASKS_SHOWN)).map((task) => (
                <li key={task.id}>
                  <Link to={`${paths.fieldUpdateForm(task.assetId)}?task=${encodeURIComponent(task.id)}`} className={row}>
                    <AssetIcon type={task.assetType} />
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{task.assetName}</span>
                      <span className="block text-sm text-muted">{taskLabel[task.kind]}: {task.reason}</span>
                      <span className="block text-sm"><DueText task={task} /></span>
                    </span>
                    <ChevronRight size={20} className="shrink-0 text-muted" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
            {tasks.length > TASKS_SHOWN && (
              <Button variant="secondary" className="mt-3 w-full" aria-expanded={all} onClick={() => setAll(!all)}>
                {all ? 'Show fewer' : `Show all ${tasks.length} tasks`}
              </Button>
            )}
          </>
        )}
      </Loaded>
    </Panel>
  )
}

function NearbyList({ here, attempt }: { here: GeolocationCoordinates | null; attempt: number }) {
  return (
    <Loaded result={useApi(`nearby:${attempt}`, () => loadNearby(here))}>
      {({ data: list, savedAt }) => (
        <>
          <CopyNote savedAt={savedAt} />
          {list.length === 0 && <p className="text-muted">No assets are recorded in your area yet.</p>}
          <ul className="divide-y divide-line">
            {list.map(({ asset, distanceM }) => (
              <li key={asset.id}>
                <Link to={paths.fieldUpdateForm(asset.id)} className={row}>
                  <AssetIcon type={asset.type} />
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{asset.name}</span>
                    <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                      <span className="font-bold tabular-nums">{formatDistance(distanceM)}</span>
                      {asset.condition ? <ConditionBadge condition={asset.condition} /> : <span className="text-muted">Not inspected</span>}
                    </span>
                  </span>
                  <ChevronRight size={20} className="shrink-0 text-muted" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </Loaded>
  )
}

export function NearbyPage() {
  const [attempt, setAttempt] = useState(1)
  // `found` belongs to one attempt; until they match, the position is still being read.
  const [found, setFound] = useState<{ attempt: number; here: GeolocationCoordinates | null }>({ attempt: 0, here: null })
  const locating = !usingMock && supported && found.attempt !== attempt

  useEffect(() => {
    if (usingMock || !supported) return
    let current = true
    const finish = (here: GeolocationCoordinates | null) => current && setFound({ attempt, here })
    navigator.geolocation.getCurrentPosition(({ coords }) => finish(coords), () => finish(null), { enableHighAccuracy: true, timeout: 10_000 })
    return () => {
      current = false
    }
  }, [attempt])

  return (
    <Page title="Field update" intro="Choose a task, or the asset in front of you.">
      <ConnectionStatus />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Tasks />
        <Panel
          title="Nearest assets"
          aside={!usingMock && supported && (
            <Button variant="secondary" onClick={() => setAttempt((n) => n + 1)} disabled={locating}>
              <LocateFixed size={18} aria-hidden /> {locating ? 'Finding…' : 'Refresh location'}
            </Button>
          )}
        >
          {locating ? <Loading label="Finding your position…" /> : <NearbyList here={found.here} attempt={attempt} />}
          {usingMock && <SampleNote>Distances are samples. They do not use this device’s position.</SampleNote>}
          <ButtonLink variant="secondary" to={paths.assets} className="mt-3 w-full">Find another asset</ButtonLink>
        </Panel>
      </div>
    </Page>
  )
}
