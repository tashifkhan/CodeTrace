import { useCountUp } from '@/hooks/useCountUp'
import { cn } from '@/lib/utils'

interface Props {
  /** null means the platform reported no value, which is not the same as 0. */
  value: number | null
  label: string
  prefix?: string
  suffix?: string
  decimals?: number
  enabled?: boolean
  size?: 'sm' | 'md' | 'lg'
  /** Optional brand/accent color for the figure (CSS color). */
  accent?: string
}

export function StatNumber({
  value, label, prefix = '', suffix = '', decimals = 0, enabled = true, size = 'md', accent,
}: Props) {
  const display = useCountUp(value ?? 0, 1200, enabled, decimals)

  const numClass = { sm: 'text-2xl', md: 'text-3xl', lg: 'text-[2.6rem]' }[size]
  // Headline figures (md/lg) wear the Geist Pixel scoreboard face; small,
  // dense figures stay in the grotesk with tabular alignment for legibility.
  const figureFont =
    size === 'sm'
      ? 'font-sans font-medium tabular-nums tracking-tight'
      : 'font-pixel tracking-normal'

  return (
    <div className="flex flex-col gap-1.5">
      <span
        className={cn('leading-none', figureFont, numClass, value == null && 'text-muted-foreground')}
        style={value == null ? undefined : { color: accent ?? 'var(--color-foreground)' }}
      >
        {value == null
          ? 'n/a'
          : `${prefix}${display.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}${suffix}`}
      </span>
      <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
        {label}
      </span>
    </div>
  )
}
