import { createContext, useContext, useState, type ReactNode } from 'react'
import { roles } from './labels'
import type { Asset, Role } from './types'

interface RoleState {
  role: Role | null
  setRole: (role: Role | null) => void
}

const KEY = 'pidt.role'
const RoleContext = createContext<RoleState>({ role: null, setRole: () => {} })

function storedRole(): Role | null {
  const value = localStorage.getItem(KEY) as Role | null
  return value && roles.includes(value) ? value : null
}

/** Prototype only: the role changes what is shown. It does not protect any data. */
export function RoleProvider({ children }: { children: ReactNode }) {
  const [role, set] = useState<Role | null>(storedRole)
  const setRole = (next: Role | null) => {
    if (next) localStorage.setItem(KEY, next)
    else localStorage.removeItem(KEY)
    set(next)
  }
  return <RoleContext value={{ role, setRole }}>{children}</RoleContext>
}

export const useRole = () => useContext(RoleContext)

/** Limits sample assets to the area a role looks after. */
export function inRoleArea(role: Role, asset: Pick<Asset, 'block' | 'panchayat'>): boolean {
  if (role === 'district') return true
  if (role === 'block') return asset.block === 'Rajakkamangalam'
  return asset.panchayat === 'Rajakkamangalam'
}
