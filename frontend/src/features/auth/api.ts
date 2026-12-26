import { api } from '@/shared/api/client'
import type { Role } from '@/shared/types'
import * as mock from './mock'

export interface RoleOption {
  role: Role
  summary: string
}

export interface Session {
  accessToken: string
  refreshToken: string
  user: { id: string; name: string; role: Role; block: string | null; panchayat: string | null }
}

/** False while the app runs on sample data: the login screen then offers a role picker. */
export const usesPassword = import.meta.env.VITE_USE_MOCK === 'false'

export const signIn = (email: string, password: string) =>
  api.post<Session>('/auth/login', { email, password }, () => mock.session)

export const getRoleOptions = () => api.get<RoleOption[]>('/auth/roles', () => mock.roleOptions)
