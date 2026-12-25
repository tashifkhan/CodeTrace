import { useMemo, useState } from 'react';
import type { RatingPoint } from '../types/api';
import { useElementWidth } from '@/hooks/useElementWidth';
import { formatDisplayDate } from '@/lib/utils';
import { RatingDelta } from './RatingDelta';

interface Props {
  history: RatingPoint[];
  /** Total height. Under 100px the chart drops the dates and the peak label. */
  height?: number;
  color?: string;
}

/** Round gridline values that fall inside the plotted range. */
function ticksWithin(lo: number, hi: number, count: number) {
  const rough = (hi - lo) / count;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((s) => s >= rough) ?? rough;
  const ticks: number[] = [];
  for (let t = Math.ceil(lo / step) * step; t <= hi; t += step) ticks.push(t);
  return ticks;
}

const clamp = (n: number, lo: number, hi: number) => Math.min(Math.max(n, lo), Math.max(lo, hi));

/** Rating over contests, evenly spaced. Hover, tap or use the arrow keys to
 *  read a single contest. */
export function RatingChart({ history, height = 72, color = 'var(--platform-codeforces)' }: Props) {
  const [ref, width] = useElementWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);

  const compact = height < 100;
  const left = 40, right = 10, top = compact ? 6 : 20, bottom = compact ? 6 : 24;

  const chart = useMemo(() => {
    if (!width || !history || history.length < 2) return null;
    const ratings = history.map((p) => p.newRating);
    const min = Math.min(...ratings);
    const max = Math.max(...ratings);
    const pad = Math.max((max - min) * 0.06, 10);
    const lo = min - pad, hi = max + pad;
    const ticks = ticksWithin(lo, hi, compact ? 2 : 4);
    const x = (i: number) => left + (i / (ratings.length - 1)) * (width - left - right);
    const y = (r: number) => top + (1 - (r - lo) / (hi - lo)) * (height - top - bottom);
    const line = ratings.map((r, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(r).toFixed(1)}`).join('');
    const area = `${line}L${x(ratings.length - 1).toFixed(1)},${y(lo)}L${left},${y(lo)}Z`;
    return { ticks, x, y, line, area, max, peak: ratings.lastIndexOf(max) };
  }, [history, width, height, compact, top, bottom]);

  if (!history || history.length < 2) {
    return (
      <p className="flex items-center justify-center text-xs text-muted-foreground" style={{ height }}>
        Not enough rated contests to draw a chart
      </p>
    );
  }

  const last = history.length - 1;
  const point = active == null ? null : history[active];

  const moveTo = (clientX: number, el: Element) => {
    const px = clientX - el.getBoundingClientRect().left;
    setActive(clamp(Math.round(((px - left) / (width - left - right)) * last), 0, last));
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (e.key === 'Escape') setActive(null);
    if (!step) return;
    e.preventDefault();
    setActive((i) => clamp((i ?? last) + step, 0, last));
  };

  return (
    <div ref={ref} className="relative w-full" style={{ height }}>
      {chart && (
        <svg
          width={width}
          height={height}
          role="img"
          tabIndex={0}
          aria-label={`Rating over ${history.length} contests. Now ${history[last].newRating}, peak ${chart.max}.`}
          className="block touch-pan-y"
          onPointerMove={(e) => moveTo(e.clientX, e.currentTarget)}
          onPointerDown={(e) => moveTo(e.clientX, e.currentTarget)}
          onPointerLeave={() => setActive(null)}
          onKeyDown={onKeyDown}
          onBlur={() => setActive(null)}
        >
          {chart.ticks.map((t) => (
            <g key={t}>
              <line x1={left} x2={width - right} y1={chart.y(t)} y2={chart.y(t)} stroke="var(--color-border)" />
              <text x={left - 8} y={chart.y(t) + 3.5} textAnchor="end" fontSize={10} className="tnum fill-muted-foreground font-mono">
                {t.toLocaleString()}
              </text>
            </g>
          ))}

          <path d={chart.area} fill={color} fillOpacity={0.1} />
          <path
            d={chart.line}
            pathLength={1}
            fill="none"
            stroke={color}
            strokeWidth={2}
            strokeLinejoin="round"
            className="rating-line"
          />

          {!compact && (
            <>
              <circle cx={chart.x(chart.peak)} cy={chart.y(chart.max)} r={4} fill={color} stroke="var(--color-background)" strokeWidth={2} />
              <text
                x={clamp(chart.x(chart.peak), left + 32, width - right - 32)}
                y={chart.y(chart.max) - 9}
                textAnchor="middle"
                fontSize={11}
                className="fill-foreground font-mono"
              >
                Peak {chart.max.toLocaleString()}
              </text>
              {[0, last].map((i) => (
                <text
                  key={i}
                  x={i ? width - right : left}
                  y={height - 5}
                  textAnchor={i ? 'end' : 'start'}
                  fontSize={10}
                  className="fill-muted-foreground font-mono"
                >
                  {formatDisplayDate(history[i].ratingUpdateTimeSeconds, { month: 'short', year: 'numeric' })
                    ?? (i ? 'Latest contest' : 'First contest')}
                </text>
              ))}
            </>
          )}

          {active != null && point && (
            <g>
              <line x1={chart.x(active)} x2={chart.x(active)} y1={top} y2={height - bottom} stroke="var(--color-muted-foreground)" strokeOpacity={0.6} />
              <circle cx={chart.x(active)} cy={chart.y(point.newRating)} r={4.5} fill={color} stroke="var(--color-background)" strokeWidth={2} />
            </g>
          )}
        </svg>
      )}

      {chart && active != null && point && (
        <div
          role="status"
          className="pointer-events-none absolute z-20 w-52 -translate-x-1/2 -translate-y-full rounded-lg border border-border bg-popover px-3 py-2 shadow-xl shadow-black/50"
          style={{ left: clamp(chart.x(active), 104, width - 104), top: chart.y(point.newRating) - 12 }}
        >
          <p className="truncate text-xs text-muted-foreground">{point.contestName}</p>
          <p className="flex items-baseline gap-2">
            <span className="tnum font-mono text-sm font-medium text-foreground">{point.newRating.toLocaleString()}</span>
            {active > 0 && <RatingDelta delta={point.newRating - point.oldRating} className="text-xs" />}
            {point.rank > 0 && (
              <span className="tnum ml-auto font-mono text-[11px] text-muted-foreground">rank {point.rank.toLocaleString()}</span>
            )}
          </p>
          {point.ratingUpdateTimeSeconds != null && (
            <p className="text-[11px] text-muted-foreground">{formatDisplayDate(point.ratingUpdateTimeSeconds)}</p>
          )}
        </div>
      )}
    </div>
  );
}
