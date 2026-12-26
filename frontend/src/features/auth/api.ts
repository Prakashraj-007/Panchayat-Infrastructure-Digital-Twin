import { api } from '@/shared/api/client'
import type { Role } from '@/shared/types'
import * as mock from './mock'

export interface RoleOption {
  role: Role
  summary: string
}

export const getRoleOptions = () => api.get<RoleOption[]>('/auth/roles', () => mock.roleOptions)
