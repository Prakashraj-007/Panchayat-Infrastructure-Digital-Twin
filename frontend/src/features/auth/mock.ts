import type { RoleOption, Session } from './api'

export const session: Session = {
  accessToken: '',
  refreshToken: '',
  user: { id: 'sample', name: 'Sample user', role: 'panchayat', block: 'Rajakkamangalam', panchayat: 'Rajakkamangalam' },
}

export const roleOptions: RoleOption[] = [
  { role: 'district', summary: 'See every block, spending and the repair ranking.' },
  { role: 'block', summary: 'Follow the panchayats in one block and review evidence.' },
  { role: 'panchayat', summary: 'Manage one panchayat’s assets, works and warranties.' },
  { role: 'field', summary: 'Visit nearby assets, take photos and fill checklists.' },
]
