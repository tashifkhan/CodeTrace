import { StatNumber } from './StatNumber'

export interface BandStat {
  value: number | null
  label: string
  prefix?: string
  suffix?: string
  decimals?: number
}

/** Joined editorial stat strip: a row of figures separated by hairline
 *  dividers. Collapses to a 2-col grid on mobile. Figures stay neutral so the
 *  platform color in the hero marks the one headline number. */
export function StatBand({ stats }: { stats: BandStat[] }) {
  if (stats.length === 0) return null
  return (
    <div className="stat-band grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-flow-col sm:auto-cols-fr sm:grid-cols-none sm:gap-x-0">
      {stats.map((s) => (
        <div key={s.label} className="py-1 sm:px-6 sm:first:pl-0 sm:last:pr-0">
          <StatNumber {...s} />
        </div>
      ))}
    </div>
  )
}
