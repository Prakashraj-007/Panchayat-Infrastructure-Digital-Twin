import { cx } from './ui'

/** "Our Kanniyakumari" in Tamil. */
export const ourKanniyakumari = 'நம்ம கன்னியாகுமரி'

/** Large, faint words over the bottom of a screen. The parent needs `relative`. They never block a tap. */
export function Watermark({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cx('pointer-events-none absolute inset-x-0 bottom-0 overflow-hidden text-center select-none [container-type:inline-size] print:hidden', className)}>
      <span lang="ta" className="block font-display text-[clamp(1.5rem,8.2cqw,7rem)] leading-[1.5] font-extrabold whitespace-nowrap text-brand-dark opacity-5">{ourKanniyakumari}</span>
    </div>
  )
}
