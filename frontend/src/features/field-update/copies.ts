/** Copies of lists and forms, so that Field update opens without a network. */
import { isRefused } from '@/shared/api/client'
import { getUpdateForm, getUpdateForms, usingMock, type UpdateForm } from './api'
import { getRow, putRow, userId } from './phoneStore'

interface Copy<T> {
  id: string
  savedAt: number
  data: T
}

export interface Opened<T> {
  data: T
  /** When the copy was made. Empty when the data has just come from the server. */
  savedAt: number | null
}

const SLOW_MS = 6000
const keyOf = (name: string) => `${userId()}:${name}`

async function keep(name: string, data: unknown) {
  // Without room on the phone the app still works online.
  await putRow('copies', { id: keyOf(name), savedAt: Date.now(), data } as Copy<unknown>).catch(() => null)
}

/** The newest data, or the copy on the phone when the network is missing or very slow. */
export async function withCopy<T>(name: string, load: () => Promise<T>): Promise<Opened<T>> {
  if (usingMock) return { data: await load(), savedAt: null }
  const copy = await getRow<Copy<T>>('copies', keyOf(name)).catch(() => undefined)
  const fresh = load().then(async (data): Promise<Opened<T>> => {
    await keep(name, data)
    return { data, savedAt: null }
  })
  if (!copy) return fresh
  const fromPhone: Opened<T> = { data: copy.data, savedAt: copy.savedAt }
  const slow = new Promise<Opened<T>>((resolve) => setTimeout(() => resolve(fromPhone), SLOW_MS))
  return Promise.race([fresh, slow]).catch((error: unknown) => {
    if (isRefused(error)) throw error
    return fromPhone
  })
}

export const openForm = (id: string) => withCopy(`form:${id}`, () => getUpdateForm(id))

/** Keeps the forms of the listed assets while there is a network. */
export async function keepForms(ids: string[]) {
  if (usingMock || !ids.length) return
  const forms = await getUpdateForms([...new Set(ids)].slice(0, 60)).catch((): UpdateForm[] => [])
  await Promise.all(forms.map((form) => keep(`form:${form.asset.id}`, form)))
}
