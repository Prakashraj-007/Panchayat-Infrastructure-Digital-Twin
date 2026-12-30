import { LogOut, Menu, X } from 'lucide-react'
import { Suspense, useEffect, useRef } from 'react'
import { Navigate, NavLink, Outlet, useLocation, useNavigation } from 'react-router'
import { cx, Loading } from '@/shared/components/ui'
import { roleArea, roleLabel } from '@/shared/labels'
import { paths } from '@/shared/paths'
import { useFeatures } from '@/shared/registry'
import { useRole } from '@/shared/role'
import { getArea } from '@/shared/session'
import type { FeatureModule, MenuItem } from '@/shared/types'

const groups: MenuItem['group'][] = ['Overview', 'Field work', 'Monitoring', 'Planning']

function SampleTag() {
  return <span className="whitespace-nowrap rounded-full bg-fair px-2.5 py-0.5 text-xs font-bold text-ink">Sample data</span>
}

/** Fetches the other screens in the background, so that opening one does not wait for its files. */
function usePrefetch(features: FeatureModule[]) {
  useEffect(() => {
    const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } }
    if (!import.meta.env.PROD || connection?.saveData) return
    let stopped = false
    const timer = setTimeout(async () => {
      for (const { lazy } of features.flatMap((f) => f.routes)) {
        if (stopped) return
        // A failure here is harmless: the screen fetches its files again when it is opened.
        if (typeof lazy === 'function') await Promise.resolve(lazy()).catch(() => null)
      }
    }, 1500)
    return () => {
      stopped = true
      clearTimeout(timer)
    }
  }, [features])
}

function MenuList({ items, isActive, onNavigate }: { items: MenuItem[]; isActive: (path: string) => boolean; onNavigate?: () => void }) {
  return groups.map((group) => {
    const inGroup = items.filter((i) => i.group === group).sort((a, b) => a.order - b.order)
    if (!inGroup.length) return null
    return (
      <div key={group}>
        <h2 className="px-3 pb-1 text-xs font-semibold text-white/65">{group}</h2>
        <ul>
          {inGroup.map(({ path, label, icon: Icon }) => (
            <li key={path}>
              <NavLink to={path} onClick={onNavigate} className={cx('flex min-h-10 items-center gap-3 rounded-md px-3 text-sm font-medium', isActive(path) ? 'bg-white text-brand-dark' : 'text-white/90 hover:bg-white/10')}>
                <Icon size={18} aria-hidden /> {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </div>
    )
  })
}

export function Layout() {
  const { role, setRole } = useRole()
  const features = useFeatures()
  const { pathname } = useLocation()
  const next = useNavigation().location
  const more = useRef<HTMLDialogElement>(null)
  usePrefetch(features)
  if (!role) return <Navigate to={paths.login} replace />

  const items = features.filter((f) => f.menu && (!f.roles || f.roles.includes(role))).map((f) => f.menu!)
  const bottom = items.filter((i) => i.phoneOrder !== undefined).sort((a, b) => a.phoneOrder! - b.phoneOrder!).slice(0, 4)
  // The tapped item is marked at once, while its screen is still loading.
  const showing = next?.pathname ?? pathname
  const isActive = (path: string) => showing === path || showing.startsWith(`${path}/`)
  const inMore = !bottom.some((i) => isActive(i.path))

  return (
    <div className="flex h-dvh flex-col md:flex-row">
      <nav aria-label="Main menu" className="hidden w-60 shrink-0 flex-col gap-5 overflow-y-auto bg-brand-dark p-3 text-white md:flex">
        <p className="px-3 pt-2 text-lg leading-tight font-bold">Panchayat Infrastructure Digital Twin</p>
        <MenuList items={items} isActive={isActive} />
      </nav>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="flex min-h-14 shrink-0 items-center gap-3 border-b border-line bg-white px-4 md:px-8">
          <p className="min-w-0 flex-1 truncate text-sm">
            <span className="font-semibold">{roleLabel[role]}</span>
            <span className="text-muted max-sm:hidden"> · {getArea() ?? roleArea[role]}</span>
          </p>
          <SampleTag />
          <button type="button" onClick={() => setRole(null)} className="flex min-h-11 items-center gap-2 text-sm font-semibold text-brand hover:underline">
            <LogOut size={16} aria-hidden /> {import.meta.env.VITE_USE_MOCK === 'false' ? 'Sign out' : 'Switch role'}
          </button>
        </header>
        <div role="status" className="relative z-10 h-0">
          {next && <div className="h-1 animate-pulse bg-brand"><span className="sr-only">Loading</span></div>}
        </div>
        <main className="min-h-0 flex-1 overflow-y-auto">
          <Suspense fallback={<Loading />}>
            <Outlet />
          </Suspense>
        </main>
      </div>

      <nav aria-label="Phone menu" className="grid shrink-0 auto-cols-fr grid-flow-col border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
        {bottom.map(({ path, label, icon: Icon }) => (
          <NavLink key={path} to={path} className={cx('flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 text-center text-xs leading-tight font-medium', isActive(path) ? 'text-brand shadow-[inset_0_3px_0_var(--color-brand)]' : 'text-muted')}>
            <Icon size={20} aria-hidden /> {label}
          </NavLink>
        ))}
        <button type="button" onClick={() => more.current?.showModal()} className={cx('flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium', inMore ? 'text-brand shadow-[inset_0_3px_0_var(--color-brand)]' : 'text-muted')}>
          <Menu size={20} aria-hidden /> More
        </button>
      </nav>

      <dialog ref={more} aria-label="All screens" className="m-0 h-dvh max-h-none w-full max-w-none bg-brand-dark p-4 text-white backdrop:bg-ink/50">
        <div className="mb-4 flex items-center justify-between">
          <p className="px-3 text-lg font-bold">All screens</p>
          <button type="button" aria-label="Close menu" onClick={() => more.current?.close()} className="grid size-11 place-items-center rounded-md hover:bg-white/10">
            <X size={22} aria-hidden />
          </button>
        </div>
        <div className="space-y-5">
          <MenuList items={items} isActive={isActive} onNavigate={() => more.current?.close()} />
        </div>
      </dialog>
    </div>
  )
}
