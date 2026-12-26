import { cx } from '@/shared/components/ui'

export function Tabs({ tabs, active, onChange }: { tabs: { id: string; label: string }[]; active: string; onChange: (id: string) => void }) {
  return (
    <div role="group" aria-label="Passport sections" className="flex overflow-x-auto border-b border-line">
      {tabs.map((t) => (
        <button key={t.id} type="button" aria-pressed={t.id === active} onClick={() => onChange(t.id)} className={cx('min-h-11 shrink-0 border-b-3 px-3 text-sm font-semibold whitespace-nowrap md:px-4', t.id === active ? 'border-brand text-brand' : 'border-transparent text-muted hover:text-ink')}>
          {t.label}
        </button>
      ))}
    </div>
  )
}
