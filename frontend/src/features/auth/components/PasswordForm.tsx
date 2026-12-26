import { useState } from 'react'
import { Button, Field, Input } from '@/shared/components/ui'
import { setArea, setTokens } from '@/shared/session'
import type { Role } from '@/shared/types'
import { signIn, type Session } from '../api'

function areaName({ role, block, panchayat }: Session['user']): string {
  if (role === 'district') return 'Kanniyakumari district'
  return role === 'block' ? `${block} block` : `${panchayat} panchayat`
}

export function PasswordForm({ onSignedIn }: { onSignedIn: (role: Role) => void }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  return (
    <form
      className="w-full max-w-lg space-y-5"
      onSubmit={async (e) => {
        e.preventDefault()
        setBusy(true)
        setError('')
        try {
          const session = await signIn(email, password)
          setTokens(session.accessToken, session.refreshToken)
          setArea(areaName(session.user))
          onSignedIn(session.user.role)
        } catch (cause) {
          setError(cause instanceof Error ? cause.message : 'Sign-in failed.')
          setBusy(false)
        }
      }}
    >
      <h2 className="text-xl font-semibold">Sign in</h2>
      <Field label="Email">
        <Input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      <Field label="Password">
        <Input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
      </Field>
      {error && <p role="alert" className="rounded-md border border-critical/40 bg-white p-3">{error}</p>}
      <Button type="submit" className="w-full" disabled={busy}>{busy ? 'Signing in' : 'Sign in'}</Button>
      <p className="text-sm text-muted">For officers and panchayat staff only.</p>
    </form>
  )
}
