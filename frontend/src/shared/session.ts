const KEY = 'pidt.token'

/** The signed-in user's Supabase token. Empty while VITE_USE_MOCK is on. */
export const getToken = () => localStorage.getItem(KEY)
export const setToken = (token: string | null) => {
  if (token) localStorage.setItem(KEY, token)
  else localStorage.removeItem(KEY)
}
