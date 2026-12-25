interface Props {
  value: React.ReactNode
  label: string
  sub?: string
  accent?: string
}

/** Quiet enclosed metric tile for 2×2 / n-col grids of secondary figures. */
export function MetricTile({ value, label, sub, accent }: Props) {
  return (
    <div className="tile flex flex-col gap-1.5 px-4 py-3.5">
      <span
        className="text-2xl font-normal leading-none tracking-tight"
        style={{ color: accent ?? 'var(--color-foreground)' }}
      >
        {value}
      </span>
      <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
        {label}
      </span>
      {sub && <span className="font-mono text-[11px] text-muted-foreground/80">{sub}</span>}
    </div>
  )
}
