/** Signed rating change. The sign carries the direction, color repeats it. */
export function RatingDelta({ delta, className = '' }: { delta: number; className?: string }) {
  const color = delta > 0
    ? 'var(--difficulty-easy)'
    : delta < 0 ? 'var(--difficulty-hard)' : 'var(--color-muted-foreground)'
  return (
    <span className={`tnum font-mono ${className}`} style={{ color }}>
      {delta > 0 ? '+' : delta < 0 ? '−' : ''}{Math.abs(delta)}
    </span>
  )
}
