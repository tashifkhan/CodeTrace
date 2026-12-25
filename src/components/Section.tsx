import { cn } from '@/lib/utils'

/** Editorial section wrapper shared by the platform detail pages: a numbered
 *  heading with a hairline rule instead of a boxed card. The section number is
 *  rendered via a CSS counter declared on `.section-group` so it stays correct
 *  even with conditional blocks. An optional accent tints the number and the
 *  tick that starts the rule. */
export function Section({
  title,
  note,
  accent,
  className,
  children,
}: {
  title: string
  /** Short count or scope shown at the end of the rule, e.g. "51 attended". */
  note?: string
  accent?: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <section className={cn('section-rise editorial-section', className)}>
      <div className="mb-5 flex items-center gap-3">
        <span
          className="shrink-0 font-pixel text-sm tabular-nums leading-none"
          style={{ color: accent ?? 'var(--color-primary)' }}
          aria-hidden
        />
        <h2 className="min-w-0 font-heading text-sm font-semibold uppercase tracking-[0.1em] text-foreground sm:text-base">
          {title}
        </h2>
        <span className="relative h-px min-w-4 flex-1 bg-border">
          {accent && (
            <span className="absolute left-0 top-0 h-px w-6" style={{ background: accent }} />
          )}
        </span>
        {note && <span className="shrink-0 font-mono text-[11px] text-muted-foreground">{note}</span>}
      </div>
      <div className="flex flex-col gap-5">
        {children}
      </div>
    </section>
  )
}

/** Wrapper that resets the CSS section counter for its children. Put every
 *  detail page body inside one of these so section numbers start at 01. */
export function SectionGroup({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn('section-group mt-4 flex flex-col gap-12 [counter-reset:section]', className)}>
      {children}
    </div>
  )
}
