import { getToken } from '@/shared/session'
import type { Condition } from '@/shared/types'
import { addInspectionPhoto, completeTask, sendUpdate } from './api'

const DB_NAME = 'pidt-field-update'
const DB_VERSION = 1
const STORE = 'inspections'
const QUEUE_EVENT = 'pidt:field-update-queue'

export type QueueStatus = 'pending' | 'failed' | 'synced'

export interface QueuedPhoto {
  blob: Blob
  name: string
  type: string
  capturedAt: string
  lat: number | null
  lng: number | null
  accuracyM: number | null
}

export interface QueuedInspection {
  id: string
  userId: string
  assetId: string
  assetName: string
  condition: Condition
  checklist: Record<string, boolean>
  notes: string
  capturedAt: string
  taskId: string | null
  photo: QueuedPhoto | null
  inspectionSynced: boolean
  photoSynced: boolean
  taskSynced: boolean
  status: QueueStatus
  lastError: string | null
  createdAt: string
}

/** Reads `sub` from the stored JWT strictly to keep each user's offline queue separate. */
export function currentUserId(): string | null {
  const token = getToken()
  if (!token) return null
  const parts = token.split('.')
  if (parts.length < 2) return null
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4)
    const payload = JSON.parse(atob(padded)) as { sub?: unknown }
    return typeof payload.sub === 'string' && payload.sub.length > 0 ? payload.sub : null
  } catch {
    return null
  }
}

export function subscribeQueue(listener: () => void): () => void {
  window.addEventListener(QUEUE_EVENT, listener)
  return () => window.removeEventListener(QUEUE_EVENT, listener)
}

function notifyQueue() {
  window.dispatchEvent(new Event(QUEUE_EVENT))
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: 'id' })
        store.createIndex('byUser', 'userId', { unique: false })
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Could not open offline storage.'))
  })
}

export async function saveQueuedInspection(record: QueuedInspection): Promise<void> {
  const db = await openDb()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    tx.objectStore(STORE).put(record)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error ?? new Error('Could not save offline inspection.'))
  })
  db.close()
  notifyQueue()
}

export async function listQueuedInspections(userId: string): Promise<QueuedInspection[]> {
  const db = await openDb()
  const items = await new Promise<QueuedInspection[]>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly')
    const index = tx.objectStore(STORE).index('byUser')
    const req = index.getAll(userId)
    req.onsuccess = () => resolve((req.result as QueuedInspection[]) ?? [])
    req.onerror = () => reject(req.error ?? new Error('Could not read offline queue.'))
  })
  db.close()
  return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

async function patchQueuedInspection(id: string, patch: Partial<QueuedInspection>): Promise<QueuedInspection | null> {
  const db = await openDb()
  const updated = await new Promise<QueuedInspection | null>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    const store = tx.objectStore(STORE)
    const getReq = store.get(id)
    let next: QueuedInspection | null = null
    getReq.onsuccess = () => {
      const existing = getReq.result as QueuedInspection | undefined
      if (!existing) return
      next = { ...existing, ...patch }
      store.put(next)
    }
    getReq.onerror = () => reject(getReq.error ?? new Error('Could not read offline item.'))
    tx.oncomplete = () => resolve(next)
    tx.onerror = () => reject(tx.error ?? new Error('Could not update offline item.'))
  })
  db.close()
  notifyQueue()
  return updated
}

export async function clearSyncedInspections(userId: string): Promise<void> {
  const db = await openDb()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    const store = tx.objectStore(STORE)
    const req = store.index('byUser').openCursor(IDBKeyRange.only(userId))
    req.onsuccess = () => {
      const cursor = req.result
      if (!cursor) return
      const item = cursor.value as QueuedInspection
      if (item.status === 'synced') cursor.delete()
      cursor.continue()
    }
    req.onerror = () => reject(req.error ?? new Error('Could not clear synced items.'))
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error ?? new Error('Could not clear synced items.'))
  })
  db.close()
  notifyQueue()
}

function buildPhotoFormData(photo: QueuedPhoto): FormData {
  const form = new FormData()
  form.set('file', new File([photo.blob], photo.name, { type: photo.type }))
  form.set('capturedAt', photo.capturedAt)
  if (photo.lat !== null && photo.lng !== null) {
    form.set('lat', String(photo.lat))
    form.set('lng', String(photo.lng))
    if (photo.accuracyM !== null) form.set('accuracyM', String(photo.accuracyM))
  }
  return form
}

let activeSync: Promise<SyncSummary> | null = null

export interface SyncSummary {
  synced: number
  failed: number
}

async function runSync(userId: string): Promise<SyncSummary> {
  const items = (await listQueuedInspections(userId)).filter((item) => item.status !== 'synced')
  let synced = 0
  let failed = 0

  for (const initial of items) {
    let item = initial
    try {
      if (!item.inspectionSynced) {
        const res = await sendUpdate({
          id: item.id,
          assetId: item.assetId,
          condition: item.condition,
          checklist: item.checklist,
          notes: item.notes,
          capturedAt: item.capturedAt,
        })
        if (!res.saved) throw new Error('Prototype mode: offline sync is disabled.')
        item = (await patchQueuedInspection(item.id, { inspectionSynced: true, lastError: null })) ?? { ...item, inspectionSynced: true }
      }
      if (item.photo && !item.photoSynced) {
        await addInspectionPhoto(item.id, buildPhotoFormData(item.photo))
        item = (await patchQueuedInspection(item.id, { photoSynced: true, lastError: null })) ?? { ...item, photoSynced: true }
      }
      if (item.taskId && !item.taskSynced) {
        await completeTask(item.taskId, { inspectionId: item.id })
        item = (await patchQueuedInspection(item.id, { taskSynced: true, lastError: null })) ?? { ...item, taskSynced: true }
      }
      await patchQueuedInspection(item.id, { status: 'synced', lastError: null })
      synced += 1
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Sync failed. Will retry when online.'
      await patchQueuedInspection(item.id, { status: 'failed', lastError: message })
      failed += 1
    }
  }
  return { synced, failed }
}

export function syncUserQueue(userId: string): Promise<SyncSummary> {
  if (activeSync) return activeSync
  const work = navigator.locks
    ? navigator.locks.request(`pidt.field-update.sync.${userId}`, () => runSync(userId))
    : runSync(userId)
  activeSync = work.finally(() => {
    activeSync = null
  })
  return activeSync
}
