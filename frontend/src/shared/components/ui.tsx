import { LoaderCircle, TriangleAlert } from 'lucide-react'
import type { ButtonHTMLAttributes, ComponentProps, ReactNode } from 'react'
import { Link } from 'react-router'
import { assetTypeIcon, assetTypeLabel, conditionLabel } from '../labels'
import type { AssetType, Condition } from '../types'

export const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ')

/** Standard scrolling page. Map screens fill the space themselves instead. */
export function Page({ title, intro, actions, children }: { title: string; intro?: ReactNode; actions?: ReactNode; children: ReactNode }) {
  return (
    <>
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-5 md:px-8 md:py-6">
          <div className="min-w-0 max-w-2xl">
            <h1 className="text-[1.75rem] leading-tight font-bold md:text-[2rem]">{title}</h1>
            {intro && <div className="mt-1 text-muted">{intro}</div>}
          </div>
          {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
        </div>
      </header>
      <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 md:px-8">{children}</div>
    </>
  )
}

export function Panel({ title, aside, className, children }: { title?: ReactNode; aside?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <section className={cx('card min-w-0 p-4 md:p-5', className)}>
      {title && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl leading-tight font-semibold">{title}</h2>
          {aside}
        </div>
      )}
      {children}
    </section>
  )
}

const buttonStyles = {
  primary: 'bg-brand text-white shadow-sm hover:bg-brand-dark',
  secondary: 'border border-line bg-white text-ink hover:border-brand hover:text-brand',
}
const buttonBase = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50'
type Variant = keyof typeof buttonStyles

export function Button({ variant = 'primary', className, type = 'button', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button type={type} className={cx(buttonBase, buttonStyles[variant], className)} {...rest} />
}

export function ButtonLink({ variant = 'primary', className, ...rest }: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link className={cx(buttonBase, buttonStyles[variant], className)} {...rest} />
}

const badgeStyles: Record<Condition, string> = {
  good: 'bg-good', fair: 'bg-fair', poor: 'bg-poor', critical: 'bg-critical',
}
const badgeTints: Record<Condition, string> = {
  good: 'border-good/35 bg-good/10', fair: 'border-fair/60 bg-fair/15', poor: 'border-poor/40 bg-poor/10', critical: 'border-critical/35 bg-critical/8',
}

/** Condition is always written out, never shown by colour alone. */
export function ConditionBadge({ condition }: { condition: Condition }) {
  return (
    <span className={cx('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-sm font-semibold', badgeTints[condition])}>
      <span className={cx('size-2.5 rounded-full', badgeStyles[condition])} aria-hidden />
      {conditionLabel[condition]}
    </span>
  )
}

export function AssetTypeTag({ type }: { type: AssetType }) {
  const Icon = assetTypeIcon[type]
  return (
    <span className="inline-flex items-center gap-1.5 text-sm text-muted">
      <Icon size={16} aria-hidden /> {assetTypeLabel[type]}
    </span>
  )
}

/** The picture of an asset's type, at the start of a row. */
export function AssetIcon({ type }: { type: AssetType }) {
  const Icon = assetTypeIcon[type]
  return <span className="grid size-10 shrink-0 place-items-center rounded-md bg-brand-soft text-brand" title={assetTypeLabel[type]}><Icon size={20} aria-hidden /></span>
}

export function Loading({ label = 'Loading' }: { label?: string }) {
  return (
    <p role="status" className="flex items-center gap-2 p-6 text-muted">
      <LoaderCircle size={18} className="animate-spin" aria-hidden /> {label}
    </p>
  )
}

export function ErrorMessage({ message }: { message: string }) {
  return (
    <div role="alert" className="m-4 flex items-start gap-2 rounded-md border border-critical/40 bg-white p-4">
      <TriangleAlert size={18} className="mt-0.5 shrink-0 text-critical" aria-hidden />
      <p>This could not be loaded. {message}</p>
    </div>
  )
}

/** For an action that failed. ErrorMessage is for data that could not be loaded. */
export function ActionError({ message }: { message: string }) {
  if (!message) return null
  return (
    <p role="alert" className="flex items-start gap-2 rounded-md border border-critical/40 bg-white p-3">
      <TriangleAlert size={18} className="mt-0.5 shrink-0 text-critical" aria-hidden /> {message}
    </p>
  )
}

/** Shows loading and error states, then the content once data has arrived. */
export function Loaded<T>({ result, children }: { result: { data?: T; error?: string }; children: (data: T) => ReactNode }) {
  if (result.error) return <ErrorMessage message={result.error} />
  if (result.data === undefined) return <Loading />
  return children(result.data)
}

const inputStyle = 'min-h-11 w-full rounded-md border border-line bg-white px-3 py-2 text-base text-ink transition-colors placeholder:text-muted/70 hover:border-muted/50 focus:border-brand'

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block space-y-1">
      <span className="text-sm font-semibold">{label}</span>
      {children}
      {hint && <span className="block text-sm text-muted">{hint}</span>}
    </label>
  )
}
export const Input = ({ className, ...rest }: ComponentProps<'input'>) => <input className={cx(inputStyle, className)} {...rest} />
export const TextArea = ({ className, ...rest }: ComponentProps<'textarea'>) => <textarea rows={3} className={cx(inputStyle, className)} {...rest} />
export const Select = ({ className, ...rest }: ComponentProps<'select'>) => <select className={cx(inputStyle, className)} {...rest} />

export function Facts({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">
      {items.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-sm text-muted">{label}</dt>
          <dd className="font-medium wrap-break-word">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

/** Marks text that a real calculation or model will produce later. */
export function SampleNote({ children }: { children: ReactNode }) {
  return <p className="rounded-md border-l-4 border-brand bg-brand-soft px-3 py-2 text-sm text-brand-dark">{children}</p>
}
