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
import { sceneAt } from '../components/scenes'
import { Shoreline } from '../components/Shoreline'

/** On trial: the scene shown faintly behind the sign-in form. Set to false to remove it. */
const showWatermark = true

export function LoginPage() {
  const options = useApi('roles', getRoleOptions)
  const { setRole } = useRole()
  const navigate = useNavigate()
  const [choice, setChoice] = useState<Role>('panchayat')
  const [scene] = useState(() => sceneAt(new Date()))

  return (
    <div className="grid min-h-dvh grid-rows-[auto_1fr] bg-white lg:grid-cols-[minmax(0,1fr)_28rem] lg:grid-rows-1">
      <header className="relative h-88 overflow-hidden text-white md:h-128 lg:sticky lg:top-0 lg:h-dvh" style={{ background: scene.colour }}>
        <img
          src={scene.src}
          alt="Kanniyakumari seen from the beach: the Vivekananda Rock Memorial, the glass bridge and the Thiruvalluvar Statue, with fishing boats and palms."
          className="absolute inset-0 size-full object-cover object-[80%_50%] lg:object-[60%_50%] xl:object-[80%_50%]"
        />
        {/* Darkens only the corner behind the words, so they stay readable. */}
        <div className="absolute inset-x-0 top-0 h-3/5 bg-[radial-gradient(ellipse_at_top_left,rgb(0_0_0/0.5),transparent_70%)]" />
        <div className="relative p-5 md:p-10">
          <h1>
            <span className="block text-4xl leading-none font-extrabold tracking-tight md:text-6xl lg:text-5xl xl:text-6xl">Kanniyakumari</span>
            <span className="mt-2 block max-w-52 leading-snug font-semibold md:max-w-none md:text-xl">Panchayat Infrastructure Digital Twin</span>
          </h1>
          <p className="mt-2 hidden max-w-sm xl:block">One record for every road, tank, drain, building, pond and streetlight in our village panchayats.</p>
        </div>
        <Shoreline />
      </header>
      <main className="relative flex flex-col justify-center overflow-hidden">
        {showWatermark && <img src={scene.src} alt="" className="pointer-events-none absolute inset-0 size-full object-cover object-[73%_50%] opacity-15 mask-t-from-75% mask-t-to-100% lg:mask-t-from-100% lg:mask-l-from-60% lg:mask-l-to-100%" />}
        <div className="relative p-6 md:mx-auto md:w-full md:max-w-lg md:py-10 lg:px-10">
          <p className="mb-5 text-3xl font-bold tracking-tight">{scene.greeting}</p>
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
        </div>
      </main>
    </div>
  )
}
