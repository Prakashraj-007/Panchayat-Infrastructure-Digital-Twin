import { paths } from '../paths'
import { clearSession, getRefreshToken, getToken, setTokens } from '../session'

const useMock = import.meta.env.VITE_USE_MOCK !== 'false'
const baseUrl = import.meta.env.VITE_API_URL || '/api'

async function fromMock<T>(mock: () => T): Promise<T> {
  await new Promise((resolve) => setTimeout(resolve, 150))
  return structuredClone(mock())
}

function send(method: string, path: string, body?: unknown): Promise<Response> {
  const headers: Record<string, string> = {}
  const isForm = body instanceof FormData // the browser sets the content type of a form itself
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json'
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`
  return fetch(`${baseUrl}${path}`, { method, headers, body: body === undefined || isForm ? body : JSON.stringify(body) })
}

/** Gets new tokens. False means the user must sign in again. */
async function renew(oldToken: string | null): Promise<boolean> {
  if (getToken() !== oldToken) return getToken() !== null // another request or tab has just done it
  const refreshToken = getRefreshToken()
  if (!refreshToken) return false
  const response = await send('POST', '/auth/renew', { refreshToken })
  if (response.status === 401 || response.status === 403) return false
  if (!response.ok) throw new Error('The sign-in service did not answer. Try again.')
  const session = await response.json()
  setTokens(session.accessToken, session.refreshToken)
  return true
}

let waiting: Promise<unknown> = Promise.resolve()
/** One renewal at a time, because each refresh token works once. Locks also cover other tabs. */
function renewInTurn(oldToken: string | null): Promise<boolean> {
  if (navigator.locks) return navigator.locks.request('pidt.renew', () => renew(oldToken))
  const mine = waiting.then(() => renew(oldToken))
  waiting = mine.catch(() => null)
  return mine
}

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  const token = getToken()
  let response = await send(method, path, body)
  if (response.status === 401 && token && path !== '/auth/login') {
    if (await renewInTurn(token)) response = await send(method, path, body)
    else {
      clearSession()
      window.location.assign(paths.login)
    }
  }
  if (!response.ok) {
    const detail = await response.json().then((r) => r.detail, () => null)
    throw new Error(typeof detail === 'string' ? detail : `The server answered with error ${response.status}.`)
  }
  return response.json()
}

/**
 * The only way screens reach data. VITE_USE_MOCK decides whether `mock` or the backend answers,
 * so switching a feature over never means editing its screens. `post` also takes a FormData, for files.
 */
export const api = {
  get: <T>(path: string, mock: () => T) => (useMock ? fromMock(mock) : call<T>('GET', path)),
  post: <T>(path: string, body: unknown, mock: () => T) => (useMock ? fromMock(mock) : call<T>('POST', path, body)),
}
