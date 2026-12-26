import { Building, Landmark, MapPinned, Smartphone, type LucideIcon } from 'lucide-react'
import { roleLabel } from '@/shared/labels'
import type { Role } from '@/shared/types'
import type { RoleOption } from '../api'

const icons: Record<Role, LucideIcon> = { district: Landmark, block: MapPinned, panchayat: Building, field: Smartphone }

export function RoleChoice({ option, checked, onSelect }: { option: RoleOption; checked: boolean; onSelect: () => void }) {
  const Icon = icons[option.role]
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-line bg-white p-4 has-checked:border-brand has-checked:bg-brand-soft has-focus-visible:outline-3 has-focus-visible:outline-brand">
      <input type="radio" name="role" className="sr-only" checked={checked} onChange={onSelect} />
      <Icon size={22} className="mt-0.5 shrink-0 text-brand" aria-hidden />
      <span>
        <span className="block font-semibold">{roleLabel[option.role]}</span>
        <span className="block text-sm text-muted">{option.summary}</span>
      </span>
    </label>
  )
}
