import { useEffect, useState } from 'react'

export interface DifficultyRow {
  label: string
  solved: number
  /** Problems available at this difficulty, when the platform reports it. */
  total?: number
  /** CSS color, normally a --difficulty-* token. */
  color: string
}

/** One row per difficulty: name, bar, count and percentage. With totals the bar
 *  is progress through the platform's problems. If any total is missing, every
 *  row shows its share of everything solved, so the bars stay comparable. The
 *  caption says which. */
export function DifficultyBreakdown({ rows, caption = true }: { rows: DifficultyRow[]; caption?: boolean }) {
  const [mounted, setMounted] = useState(false)
  useEffect(() => { const t = setTimeout(() => setMounted(true), 16); return () => clearTimeout(t) }, [])

  const hasTotals = rows.every((r) => (r.total ?? 0) > 0)
  const solvedSum = rows.reduce((n, r) => n + r.solved, 0)

  return (
    <div>
      {/* Subgrid keeps every bar the same length whatever the numbers beside it. */}
      <ul className="grid grid-cols-[auto_minmax(0,1fr)_auto_auto] gap-x-3 gap-y-3.5 sm:gap-x-4">
        {rows.map((r) => {
          const base = hasTotals ? r.total ?? 0 : solvedSum
          const pct = base > 0 ? (r.solved / base) * 100 : 0
          return (
            <li key={r.label} className="col-span-full grid grid-cols-subgrid items-center">
              <span className="flex items-center gap-2 text-sm text-foreground">
                <span className="size-2 shrink-0 rounded-full" style={{ background: r.color }} aria-hidden />
                {r.label}
              </span>
              <span
                className="h-2 overflow-hidden rounded-full"
                style={{ background: `color-mix(in srgb, ${r.color} 16%, transparent)` }}
                aria-hidden
              >
                <span
                  className="block h-full rounded-full transition-[width] duration-700 ease-out"
                  style={{ width: mounted ? `${pct}%` : '0%', minWidth: r.solved > 0 ? 4 : 0, background: r.color }}
                />
              </span>
              <span className="tnum whitespace-nowrap text-right font-mono text-xs text-muted-foreground">
                <span className="text-sm text-foreground">{r.solved.toLocaleString()}</span>
                {hasTotals && ` / ${(r.total ?? 0).toLocaleString()}`}
              </span>
              <span className="tnum min-w-9 text-right font-mono text-xs text-muted-foreground">
                {pct > 0 && pct < 1 ? '<1' : Math.round(pct)}%
              </span>
            </li>
          )
        })}
      </ul>
      {caption && (
        <p className="mt-4 text-xs text-muted-foreground">
          {hasTotals ? 'Solved out of all problems at each difficulty.' : 'Share of all solved problems.'}
        </p>
      )}
    </div>
  )
}
