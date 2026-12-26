import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Button, Loaded } from '@/shared/components/ui'
import { useApi } from '@/shared/hooks/useApi'
import { roleLabel } from '@/shared/labels'
import { paths } from '@/shared/paths'
import { useRole } from '@/shared/role'
import type { Role } from '@/shared/types'
import { getRoleOptions, usesPassword } from '../api'
import { PasswordForm } from '../components/PasswordForm'
import { RoleChoice } from '../components/RoleChoice'

export function LoginPage() {
  const options = useApi('roles', getRoleOptions)
  const { setRole } = useRole()
  const navigate = useNavigate()
  const [choice, setChoice] = useState<Role>('panchayat')

  return (
    <div className="grid min-h-dvh lg:grid-cols-[2fr_3fr]">
      <header className="flex flex-col justify-end gap-3 bg-brand-dark p-6 pt-12 text-white md:p-12">
        <img src="/icon.svg" alt="" className="size-14 rounded-lg" />
        <h1 className="text-3xl font-bold tracking-tight md:text-4xl">Panchayat Infrastructure Digital Twin</h1>
        <p className="max-w-md text-white/80">One record for every road, tank, drain, building, pond and streetlight in Kanniyakumari’s village panchayats.</p>
      </header>
      <main className="flex items-center p-6 md:p-12">
        {usesPassword ? (
          <PasswordForm
            onSignedIn={(role) => {
              setRole(role)
              navigate(paths.dashboard)
            }}
          />
        ) : (
          <form
            className="w-full max-w-lg space-y-5"
            onSubmit={(e) => {
              e.preventDefault()
              setRole(choice)
              navigate(paths.dashboard)
            }}
          >
            <fieldset>
              <legend className="mb-3 text-xl font-semibold">Choose a role to continue</legend>
              <Loaded result={options}>
                {(list) => (
                  <div className="grid gap-3">
                    {list.map((o) => <RoleChoice key={o.role} option={o} checked={o.role === choice} onSelect={() => setChoice(o.role)} />)}
                  </div>
                )}
              </Loaded>
            </fieldset>
            <Button type="submit" className="w-full">Enter as {roleLabel[choice]}</Button>
            <p className="text-sm text-muted">For officers and panchayat staff only. This prototype uses sample data and does not check a password.</p>
          </form>
        )}
      </main>
    </div>
  )
}
