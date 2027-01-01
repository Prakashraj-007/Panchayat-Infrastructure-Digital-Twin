/** A small store in the browser (IndexedDB). It can hold photos, and it survives closing the app. */
import { getToken } from '@/shared/session'

type StoreName = 'outbox' | 'copies'

let opening: Promise<IDBDatabase> | null = null

function open(): Promise<IDBDatabase> {
  opening ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('pidt-field', 1)
    request.onupgradeneeded = () => {
      request.result.createObjectStore('outbox', { keyPath: 'id' })
      request.result.createObjectStore('copies', { keyPath: 'id' })
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  }).catch((error: unknown) => {
    opening = null
    throw error
  })
  return opening
}

/** Finishes only when the change is really written, not just asked for. */
async function run<T>(store: StoreName, mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open()
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(store, mode)
    const request = work(transaction.objectStore(store))
    transaction.oncomplete = () => resolve(request.result)
    transaction.onerror = () => reject(transaction.error)
    transaction.onabort = () => reject(transaction.error)
  })
}

export const putRow = <T extends { id: string }>(store: StoreName, row: T) => run(store, 'readwrite', (s) => s.put(row))
export const getRow = <T>(store: StoreName, id: string) => run<T | undefined>(store, 'readonly', (s) => s.get(id))
export const getRows = <T>(store: StoreName) => run<T[]>(store, 'readonly', (s) => s.getAll())
export const deleteRow = (store: StoreName, id: string) => run(store, 'readwrite', (s) => s.delete(id))

/** Who is signed in, read from the token. Phones are shared, so each person's records stay apart. */
export function userId(): string {
  try {
    const part = getToken()!.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    return String(JSON.parse(atob(part)).sub)
  } catch {
    return ''
  }
}

/** crypto.randomUUID is missing on a page opened without HTTPS, for example over the office Wi-Fi. */
export function newId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-')
}
