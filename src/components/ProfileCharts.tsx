import { useEffect, useRef, useState } from 'react'
import {
  LineChart, Line, XAxis, YAxis, Tooltip,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
} from 'recharts'

// The only module that imports recharts. Load it lazily.

// Measures its own width via ResizeObserver and hands an explicit pixel width
// to the chart. recharts' ResponsiveContainer measures 0 under React 19
// StrictMode's double-mount and stays blank, so we size charts ourselves.
function MeasuredChart({ height, children }: {
  height: number
  children: (width: number) => React.ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const update = (w: number) => { if (w > 0) setWidth(w) }
    update(el.getBoundingClientRect().width)
    const ro = new ResizeObserver((entries) => update(entries[0].contentRect.width))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return (
    <div ref={ref} className="w-full" style={{ height }}>
      {width > 0 ? children(width) : null}
    </div>
  )
}

// Custom radar axis label: anchor + offset based on the vertex position so
// adjacent platform names don't overlap the plot.
function PolarTick(props: {
  x?: number; y?: number; cx?: number; cy?: number; payload?: { value?: string }
}) {
  const { x = 0, y = 0, cx = 0, cy = 0, payload } = props
  const dx = x - cx
  const dy = y - cy
  const anchor = Math.abs(dx) < 14 ? 'middle' : dx > 0 ? 'start' : 'end'
  const ox = anchor === 'start' ? 6 : anchor === 'end' ? -6 : 0
  const oy = dy < -4 ? -6 : dy > 4 ? 12 : 4
  return (
    <text
      x={x + ox}
      y={y + oy}
      textAnchor={anchor}
      fontSize={10}
      fontFamily="JetBrains Mono, monospace"
      fill="#8a8a92"
    >
      {payload?.value}
    </text>
  )
}

export function EngagementRadar({ data }: {
  data: { subject: string; raw: number; label: string; value: number }[]
}) {
  return (
    <MeasuredChart height={260}>
      {(width) => (
        <RadarChart
          width={width}
          height={260}
          cx="50%"
          cy="50%"
          outerRadius="66%"
          data={data}
          margin={{ top: 16, right: 42, bottom: 16, left: 42 }}
        >
          <PolarGrid stroke="rgba(255,255,255,0.09)" />
          <PolarAngleAxis dataKey="subject" tick={<PolarTick />} />
          <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
          <Radar
            dataKey="value"
            stroke="var(--color-primary)"
            strokeWidth={1.5}
            fill="var(--color-primary)"
            fillOpacity={0.16}
          />
          <Tooltip
            content={({ payload }) => {
              if (!payload?.length) return null
              const d = payload[0].payload
              return (
                <div className="rounded-lg border border-border bg-popover px-3 py-2 text-xs shadow-lg">
                  <p className="font-medium">{d.subject}</p>
                  <p className="font-mono text-muted-foreground">
                    {d.label} <span className="text-primary">{d.raw.toLocaleString()}</span>
                  </p>
                </div>
              )
            }}
          />
        </RadarChart>
      )}
    </MeasuredChart>
  )
}

export function RatingLine({ points, color }: {
  points: { i: number; rating: number; name: string }[]
  color: string
}) {
  return (
    <MeasuredChart height={84}>
      {(width) => (
        <LineChart
          width={width}
          height={84}
          data={points}
          margin={{ top: 6, right: 2, bottom: 2, left: 2 }}
        >
          <XAxis dataKey="i" hide />
          <YAxis domain={['auto', 'auto']} hide />
          <Tooltip
            content={({ payload }) => {
              if (!payload?.length) return null
              const d = payload[0].payload
              return (
                <div className="rounded-lg border border-border bg-popover px-3 py-2 text-xs shadow-lg">
                  <p className="max-w-[200px] truncate text-muted-foreground">{d.name}</p>
                  <p className="font-mono font-bold text-foreground">{d.rating}</p>
                </div>
              )
            }}
          />
          <Line
            type="monotone"
            dataKey="rating"
            stroke={color}
            strokeWidth={1.5}
            strokeOpacity={0.9}
            // sparse histories (even a single contest) render as
            // visible points; dense ones as a clean line
            dot={points.length <= 12 ? { r: 2.5, fill: color, strokeWidth: 0 } : false}
            activeDot={{ r: 3, fill: color, strokeWidth: 0 }}
          />
        </LineChart>
      )}
    </MeasuredChart>
  )
}
