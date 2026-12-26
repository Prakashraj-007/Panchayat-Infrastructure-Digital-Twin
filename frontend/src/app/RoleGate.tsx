import { Outlet } from 'react-router'
import { ButtonLink, Page } from '@/shared/components/ui'
import { roleLabel } from '@/shared/labels'
import { paths } from '@/shared/paths'
import { useRole } from '@/shared/role'
import type { Role } from '@/shared/types'

/** Hides screens a role does not use. Real access control must be enforced by the backend. */
export function RoleGate({ roles }: { roles?: Role[] }) {
  const { role } = useRole()
  if (!role || !roles || roles.includes(role)) return <Outlet />
  return (
    <Page title="Not used by this role" intro={`This screen is for: ${roles.map((r) => roleLabel[r]).join(', ')}.`}>
      <ButtonLink to={paths.dashboard}>Go to dashboard</ButtonLink>
    </Page>
  )
}
