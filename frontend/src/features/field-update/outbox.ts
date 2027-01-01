/**
 * Updates waiting on the phone. Every update is written here first and removed when the server has it,
 * so a lost connection or a closed app loses nothing. The server saves each id once.
 */
import { useEffect, useSyncExternalStore } from 'react'
import { ApiError, isRefused } from '@/shared/api/client'
import { getToken } from '@/shared/session'
import {
  addInspectionPhoto, finishTask, sendRepairRequest, sendUpdate, usingMock,
  type FieldUpdate, type NewRepairRequest, type RainOutcome,
} from './api'
import { deleteRow, getRow, getRows, putRow, userId } from './phoneStore'

interface Waiting {
  id: string
  userId: string
  createdAt: number
  assetName: string
  /** Why the server refused it. It is not sent again until the user asks. */
  problem: string
}

export interface WaitingInspection extends Waiting {
  kind: 'inspection'
  update: FieldUpdate
  photo: { id: string; file: File; fields: Record<string, string> } | null
  tasks: { id: string; outcome: RainOutcome | null }[]
  inspectionSent: boolean
  photoSent: boolean
}

export interface WaitingRepair extends Waiting {
  kind: 'repair'
  request: NewRepairRequest
}

export type WaitingItem = WaitingInspection | WaitingRepair
export type SendResult = { state: 'sent' } | { state: 'waiting' } | { state: 'refused'; message: string; inspectionSent: boolean }

const ANSWER_MS = 20_000
const RETRY_MS = 60_000

let items: WaitingItem[] = []
const listeners = new Set<() => void>()

async function mine(): Promise<WaitingItem[]> {
  const me = userId()
  const rows = await getRows<WaitingItem>('outbox').catch((): WaitingItem[] => [])
  return rows.filter((row) => row.userId === me).sort((a, b) => a.createdAt - b.createdAt)
}

async function refresh() {
  items = await mine()
  listeners.forEach((notify) => notify())
}

async function sendInspection(item: WaitingInspection) {
  if (!item.inspectionSent) {
    await sendUpdate(item.update)
    item.inspectionSent = true
    await putRow('outbox', item)
  }
  if (item.photo && !item.photoSent) {
    const form = new FormData()
    form.set('photoId', item.photo.id)
    for (const [name, value] of Object.entries(item.photo.fields)) form.set(name, value)
    form.set('file', item.photo.file, item.photo.file.name)
    await addInspectionPhoto(item.update.id, form)
    item.photoSent = true
    await putRow('outbox', item)
  }
  for (const task of item.tasks) {
    // 409: someone else has closed the task meanwhile, so nothing is left to do.
    await finishTask(task.id, item.update.id, task.outcome).catch((error: unknown) => {
      if (!(error instanceof ApiError && error.status === 409)) throw error
    })
  }
}

async function sendWaiting() {
  const me = userId()
  for (const item of await mine()) {
    if (!getToken() || userId() !== me) return // signed out, or someone else signed in meanwhile
    if (item.problem) continue
    if (item.kind === 'repair') {
      const inspection = await getRow<WaitingInspection>('outbox', item.request.inspectionId)
      if (inspection && !inspection.inspectionSent) continue // the request needs its inspection first
    }
    try {
      if (item.kind === 'inspection') await sendInspection(item)
      else await sendRepairRequest(item.request)
      await deleteRow('outbox', item.id)
    } catch (error) {
      if (!isRefused(error)) return // no connection: everything stays for later
      await putRow('outbox', { ...item, problem: (error as Error).message })
    }
  }
}

let queue: Promise<unknown> = Promise.resolve()
/** One sender at a time, also between two open tabs where the browser allows it. */
export function sendAll(): Promise<void> {
  if (usingMock || !getToken()) return Promise.resolve()
  const next = queue
    .then(() => (navigator.locks ? navigator.locks.request('pidt.outbox', sendWaiting) : sendWaiting()))
    .catch(() => null)
    .then(refresh)
  queue = next
  return next
}

type NewItem = Omit<WaitingInspection, keyof Waiting | 'inspectionSent' | 'photoSent'> | Omit<WaitingRepair, keyof Waiting>

/** Keeps the item on the phone, then tries to send it. */
export async function submit(assetName: string, item: NewItem): Promise<SendResult> {
  const id = item.kind === 'inspection' ? item.update.id : item.request.id
  const base: Waiting = { id, userId: userId(), createdAt: Date.now(), assetName, problem: '' }
  const row: WaitingItem = item.kind === 'inspection'
    ? { ...base, ...item, inspectionSent: false, photoSent: false }
    : { ...base, ...item }
  await putRow('outbox', row).catch(() => {
    throw new Error('This phone could not keep the update. Free some space, or open the app outside private mode.')
  })
  await Promise.race([sendAll(), new Promise((resolve) => setTimeout(resolve, ANSWER_MS))])
  const left = await getRow<WaitingItem>('outbox', id)
  if (!left) return { state: 'sent' }
  await refresh()
  if (!left.problem) return { state: 'waiting' }
  // The user is still on the form and can correct it, so the refused copy goes away.
  await discard(id)
  return { state: 'refused', message: left.problem, inspectionSent: left.kind === 'inspection' && left.inspectionSent }
}

/** Removes an item, and the repair requests that can no longer be saved without it. */
export async function discard(id: string) {
  const row = await getRow<WaitingItem>('outbox', id)
  await deleteRow('outbox', id)
  if (row?.kind === 'inspection' && !row.inspectionSent) {
    for (const other of await mine()) {
      if (other.kind === 'repair' && other.request.inspectionId === id) await deleteRow('outbox', other.id)
    }
  }
  await refresh()
}

export async function tryAgain(id: string) {
  const row = await getRow<WaitingItem>('outbox', id)
  if (row) await putRow('outbox', { ...row, problem: '' })
  await sendAll()
}

let started = false
/** Called once when the app opens, from index.ts. */
export function startSending() {
  if (started) return
  started = true
  void sendAll()
  window.addEventListener('online', () => void sendAll())
  setInterval(() => { if (items.some((item) => !item.problem)) void sendAll() }, RETRY_MS)
}

const subscribe = (notify: () => void) => {
  listeners.add(notify)
  return () => { listeners.delete(notify) }
}

/** What this user still has waiting on this phone. */
export function useWaiting() {
  useEffect(() => { void sendAll() }, [])
  return useSyncExternalStore(subscribe, () => items)
}
