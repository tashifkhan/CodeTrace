import { cloneElement, memo, useMemo, useRef, useState } from 'react'
import { ActivityCalendar, type Activity } from 'react-activity-calendar'
import type { Platform } from '@/types/api'
import { PlatformIcon } from './PlatformIcon'
import { PLATFORM_ACCENT, PLATFORM_LABEL } from './platformMeta'

const THEME = { dark: ['#101015', '#252750', '#3f43a8', '#5b60e0', '#7c83ff'] }

interface Props {
  data: Activity[]
  /** date -> what each account did that day, for the tooltip. */
  breakdownByDate: Map<string, { platform: Platform; username: string; count: number }[]>
  /** Platforms with several accounts, whose rows also show the handle. */
  multiPlatforms: Set<string>
  countLabel: string
}

/** Profile activity calendar. Hover state lives here, and the calendar itself is
 *  memoized, so moving the pointer only redraws the tooltip. */
export const ActivityHeatmap = memo(function ActivityHeatmap({
  data, breakdownByDate, multiPlatforms, countLabel,
}: Props) {
  const heatmapRef = useRef<HTMLDivElement>(null)
  const [hoveredDay, setHoveredDay] = useState<{ activity: Activity; x: number; y: number } | null>(null)

  const calendar = useMemo(() => {
    const track = (activity: Activity) => (e: React.MouseEvent) => {
      const rect = heatmapRef.current?.getBoundingClientRect()
      if (!rect) return
      setHoveredDay({ activity, x: e.clientX - rect.left, y: e.clientY - rect.top })
    }
    return (
      <ActivityCalendar
        data={data}
        theme={THEME}
        colorScheme="dark"
        blockSize={12}
        blockMargin={4}
        blockRadius={3}
        fontSize={11}
        labels={{ totalCount: countLabel }}
        renderBlock={(block, activity) =>
          cloneElement(block, {
            onMouseEnter: track(activity),
            onMouseMove: track(activity),
            onMouseLeave: () => setHoveredDay(null),
            style: { cursor: 'pointer' },
          })
        }
      />
    )
  }, [data, countLabel])

  return (
    <div ref={heatmapRef} className="relative">
      <div className="-mx-2 overflow-x-auto px-2 pb-2">{calendar}</div>

      {/* Custom instant tooltip — date + per-platform breakdown */}
      {hoveredDay && (() => {
        const { activity, x, y } = hoveredDay
        const dateLabel = new Date(`${activity.date}T00:00:00`).toLocaleDateString(undefined, {
          weekday: 'short', year: 'numeric', month: 'short', day: 'numeric',
        })
        const parts = breakdownByDate.get(activity.date) ?? []
        return (
          <div
            className="pointer-events-none absolute z-50 -translate-x-1/2 -translate-y-full"
            style={{ left: x, top: y - 10 }}
          >
            <div className="relative min-w-[170px] rounded-xl border border-primary/20 bg-popover/95 px-3 py-2.5 shadow-2xl shadow-black/50 backdrop-blur-md">
              <p className="text-[11px] font-medium tracking-wide text-foreground">{dateLabel}</p>
              <p className="mb-2 flex items-baseline gap-1 font-mono text-[13px] font-bold text-primary">
                {activity.count}
                <span className="text-[10px] font-normal text-muted-foreground">
                  contribution{activity.count === 1 ? '' : 's'}
                </span>
              </p>
              {parts.length ? (
                <div className="space-y-1">
                  {parts.map((p) => (
                    <div key={`${p.platform}-${p.username}`} className="flex items-center justify-between gap-4 text-[11px]">
                      <span className="flex items-center gap-1.5" style={{ color: PLATFORM_ACCENT[p.platform] }}>
                        <PlatformIcon platform={p.platform} className="size-3" />
                        {PLATFORM_LABEL[p.platform]}
                        {multiPlatforms.has(p.platform) && (
                          <span className="font-mono text-[9px] opacity-70">{p.username}</span>
                        )}
                      </span>
                      <span className="font-mono tabular-nums text-muted-foreground">{p.count}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[11px] text-muted-foreground/60">No activity</p>
              )}
              {/* arrow */}
              <span className="absolute left-1/2 top-full size-2.5 -translate-x-1/2 -translate-y-1/2 rotate-45 rounded-[2px] border-b border-r border-primary/20 bg-popover/95" />
            </div>
          </div>
        )
      })()}
    </div>
  )
})
