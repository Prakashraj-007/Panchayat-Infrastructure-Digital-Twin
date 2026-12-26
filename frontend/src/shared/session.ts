const KEY = 'pidt.token'
const REFRESH_KEY = 'pidt.refresh'
const AREA_KEY = 'pidt.area'

const store = (key: string, value: string | null) => {
  if (value) localStorage.setItem(key, value)
  else localStorage.removeItem(key)
}

/** The signed-in user's Supabase token. Empty while VITE_USE_MOCK is on. */
export const getToken = () => localStorage.getItem(KEY)
/** Used once to get the next pair of tokens, because a token ends after about an hour. */
export const getRefreshToken = () => localStorage.getItem(REFRESH_KEY)
export const setTokens = (token: string, refreshToken: string) => {
  store(KEY, token)
  store(REFRESH_KEY, refreshToken)
}

/** The user's real area, for example "Rajakkamangalam panchayat". Empty with sample data. */
export const getArea = () => localStorage.getItem(AREA_KEY)
export const setArea = (area: string) => store(AREA_KEY, area)

export const clearSession = () => [KEY, REFRESH_KEY, AREA_KEY].forEach((key) => store(key, null))
