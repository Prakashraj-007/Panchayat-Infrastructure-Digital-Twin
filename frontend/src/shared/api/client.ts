import { getToken } from '../session'

const useMock = import.meta.env.VITE_USE_MOCK !== 'false'
const baseUrl = import.meta.env.VITE_API_URL || '/api'

async function fromMock<T>(mock: () => T): Promise<T> {
  await new Promise((resolve) => setTimeout(resolve, 150))
  return structuredClone(mock())
}

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  if (!response.ok) {
    const detail = await response.json().then((r) => r.detail, () => null)
    throw new Error(typeof detail === 'string' ? detail : `The server answered with error ${response.status}.`)
  }
  return response.json()
}

/**
 * The only way screens reach data. VITE_USE_MOCK decides whether `mock` or the backend answers,
 * so switching a feature over never means editing its screens.
 */
export const api = {
  get: <T>(path: string, mock: () => T) => (useMock ? fromMock(mock) : call<T>('GET', path)),
  post: <T>(path: string, body: unknown, mock: () => T) => (useMock ? fromMock(mock) : call<T>('POST', path, body)),
}
