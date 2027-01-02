import { CheckCircle2, Clock, RefreshCw, TriangleAlert, Wifi, WifiOff } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Button } from '@/shared/components/ui'
import { useOnline } from '@/shared/hooks/useOnline'
import { usingMock } from '../api'
import {
  clearSyncedInspections,
  currentUserId,
  listQueuedInspections,
  subscribeQueue,
  syncUserQueue,
  type QueuedInspection,
} from '../offlineQueue'

function formatTime(iso: string) {
  return new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}

export function ConnectionStatus() {
  const online = useOnline()
  const [items, setItems] = useState<QueuedInspection[]>([])
  const [syncing, setSyncing] = useState(false)
  const [storageError, setStorageError] = useState('')
  const Icon = online ? Wifi : WifiOff

  const load = useCallback(async () => {
    if (usingMock) return
    const userId = currentUserId()
    if (!userId) {
      setItems([])
      return
    }
    try {
      setItems(await listQueuedInspections(userId))
      setStorageError('')
    } catch (cause) {
      setStorageError(cause instanceof Error ? cause.message : 'Could not read saved offline items.')
    }
  }, [])

  const syncNow = useCallback(async () => {
    if (usingMock || !navigator.onLine) return
    const userId = currentUserId()
    if (!userId) return
    await Promise.resolve()
    setSyncing(true)
    try {
      await syncUserQueue(userId)
      await load()
    } catch (cause) {
      setStorageError(cause instanceof Error ? cause.message : 'Could not sync offline items.')
    } finally {
      setSyncing(false)
    }
  }, [load])

  useEffect(() => {
    if (usingMock) return
    const timer = window.setTimeout(() => {
      void load()
    }, 0)
    const unsubscribe = subscribeQueue(() => {
      void load()
    })
    return () => {
      window.clearTimeout(timer)
      unsubscribe()
    }
  }, [load])

  const pendingCount = items.filter((item) => item.status !== 'synced').length
  const syncedCount = items.length - pendingCount
  const hasPending = pendingCount > 0

  useEffect(() => {
    if (usingMock || !online || !hasPending) return
    const timer = window.setTimeout(() => {
      void syncNow()
    }, 0)
    return () => window.clearTimeout(timer)
  }, [online, hasPending, syncNow])

  async function clearSynced() {
    const userId = currentUserId()
    if (!userId) return
    await clearSyncedInspections(userId)
    await load()
  }

  if (usingMock) {
    return (
      <p role="status" className="flex items-start gap-3 rounded-lg border border-line bg-white p-4">
        <Icon size={20} className="mt-0.5 shrink-0 text-brand" aria-hidden />
        <span>
          <span className="block font-semibold">{online ? 'Online' : 'Offline'}</span>
          <span className="text-sm text-muted">
            {online ? '2 sample updates are waiting to be sent.' : 'Switch VITE_USE_MOCK=false to save offline updates.'}
          </span>
        </span>
      </p>
    )
  }

  return (
    <section role="status" className="space-y-3 rounded-lg border border-line bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <Icon size={20} className="mt-0.5 shrink-0 text-brand" aria-hidden />
          <span>
            <span className="block font-semibold">{online ? 'Online' : 'Offline'}</span>
            <span className="text-sm text-muted">
              {pendingCount > 0
                ? `${pendingCount} pending${syncedCount > 0 ? `, ${syncedCount} synced` : ''}`
                : syncedCount > 0
                  ? `All saved inspections synced (${syncedCount}).`
                  : online
                    ? 'No offline inspections waiting.'
                    : 'New inspections will be saved on this device and synced when online.'}
            </span>
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {online && pendingCount > 0 && (
            <Button type="button" variant="secondary" disabled={syncing} onClick={syncNow}>
              <RefreshCw size={16} className={syncing ? 'animate-spin' : ''} aria-hidden />
              {syncing ? 'Syncing…' : 'Sync now'}
            </Button>
          )}
          {syncedCount > 0 && (
            <Button type="button" variant="secondary" disabled={syncing} onClick={clearSynced}>
              Clear synced
            </Button>
          )}
        </div>
      </div>
      {storageError && (
        <p className="flex items-start gap-2 text-sm text-critical">
          <TriangleAlert size={16} className="mt-0.5 shrink-0" aria-hidden /> {storageError}
        </p>
      )}
      {items.length > 0 && (
        <ul className="divide-y divide-line rounded-md border border-line">
          {items.map((item) => (
            <li key={item.id} className="flex flex-wrap items-start justify-between gap-2 p-3 text-sm">
              <div className="min-w-0 flex-1 space-y-0.5">
                <p className="font-semibold">{item.assetName}</p>
                <p className="text-muted">
                  Captured {formatTime(item.capturedAt)}
                  {item.photo && (item.photo.lat !== null ? ' • Photo with GPS' : ' • Photo without GPS')}
                </p>
                {item.lastError && <p className="text-critical">{item.lastError}</p>}
              </div>
              <div className="flex items-center gap-2">
                {item.status === 'synced' ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2.5 py-0.5 font-medium text-brand-dark">
                    <CheckCircle2 size={14} aria-hidden /> Synced
                  </span>
                ) : item.status === 'failed' ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-poor/20 px-2.5 py-0.5 font-medium text-ink">
                    <TriangleAlert size={14} aria-hidden /> Pending (retry)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-paper px-2.5 py-0.5 font-medium text-ink">
                    <Clock size={14} aria-hidden /> Pending
                  </span>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
