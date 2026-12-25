import { useEffect, useMemo, useState, useRef } from 'react';
import { cn } from '@/lib/utils';
import type { GitHubContributions, LeetCodeHeatmapData, HackerRankHeatmapData } from '../types/api';

interface Props {
  // Pass one of the three data types
  calendar?: Record<string, number>;
  githubContributions?: GitHubContributions;
  leetcodeHeatmap?: LeetCodeHeatmapData;
  hackerrankHeatmap?: HackerRankHeatmapData;

  // Overrides for header stats
  totalSubmissions?: number;
  activeDays?: number;
  maxStreak?: number;
  startDate?: string;
  endDate?: string;

  // Custom label (e.g. 'contributions', 'submissions')
  label?: string;
  periodLabel?: string;
}

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const DAYS = ['', 'Mon', '', 'Wed', '', 'Fri', ''];

const LEVELS = [0, 1, 2, 3, 4].map((level) => `var(--heat-${level})`);

// Local YYYY-MM-DD — avoids the UTC shift that `toISOString()` introduces for
// non-UTC timezones (which silently misaligns every calendar lookup by a day).
function ymd(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function levelFor(count: number, max: number): number {
  if (count <= 0) return 0;
  const pct = count / max;
  if (pct < 0.25) return 1;
  if (pct < 0.5) return 2;
  if (pct < 0.75) return 3;
  return 4;
}

export function UniversalHeatmap({
  calendar,
  githubContributions,
  leetcodeHeatmap,
  hackerrankHeatmap,
  totalSubmissions: propTotal,
  activeDays: propActiveDays,
  maxStreak: propMaxStreak,
  startDate,
  endDate,
  label = 'submissions',
  periodLabel,
}: Props) {

  // Year selection state (GitHub year-keyed calendar only)
  const availableYears = useMemo(() => {
    if (githubContributions) return Object.keys(githubContributions.contributions).sort((a, b) => Number(b) - Number(a));
    return ['Current'];
  }, [githubContributions]);

  const [selectedYear, setSelectedYear] = useState<string>(availableYears[0] ?? 'Current');

  // One tooltip follows the pointer. The grid is memoized below, so moving the
  // pointer doesn't redraw ~370 cells.
  const gridWrapRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState<{ date: string; count: number; x: number; y: number } | null>(null);

  const { weeks, maxCount, computedTotal, computedActive, computedStreak } = useMemo(() => {
    let finalWeeks: { date: string; count: number }[][] = [];
    let active = 0;
    let currentStreak = 0;
    let maxStreak = 0;
    let total = 0;
    let maxCount = 0;

    if (githubContributions) {
      const yearData = githubContributions.contributions[selectedYear];
      if (yearData?.data?.user?.contributionsCollection?.contributionCalendar?.weeks) {
        finalWeeks = yearData.data.user.contributionsCollection.contributionCalendar.weeks.map(
          w => {
            const days: ({ date: string; count: number } | null)[] = new Array(7).fill(null);
            w.contributionDays.forEach(d => {
              const [y, m, day] = d.date.split('-');
              const dateObj = new Date(Number(y), Number(m) - 1, Number(day));
              const dayIndex = dateObj.getDay();
              days[dayIndex] = { date: d.date, count: d.contributionCount };
            });
            return days as { date: string; count: number }[];
          }
        );
      }
    } else {
      // Build an aligned week grid for the provided range, falling back
      // to the trailing year when no explicit range is available.
      const rangeStart = startDate ? new Date(`${startDate}T00:00:00`) : new Date();
      const rangeEnd = endDate ? new Date(`${endDate}T00:00:00`) : new Date();
      rangeStart.setHours(0, 0, 0, 0);
      rangeEnd.setHours(0, 0, 0, 0);

      if (!startDate || !endDate) {
        rangeStart.setDate(rangeEnd.getDate() - (51 * 7 + 6));
      }

      const startSunday = new Date(rangeStart);
      startSunday.setDate(rangeStart.getDate() - rangeStart.getDay());

      const endSaturday = new Date(rangeEnd);
      endSaturday.setDate(rangeEnd.getDate() + (6 - rangeEnd.getDay()));

      // If we have leetcode/hackerrank heatmap data, construct a calendar record
      let lookupCalendar = calendar ?? {};
      if (leetcodeHeatmap) {
        lookupCalendar = {};
        for (const day of leetcodeHeatmap.dailyContributions) lookupCalendar[day.date] = day.count;
      } else if (hackerrankHeatmap) {
        lookupCalendar = {};
        for (const day of hackerrankHeatmap.dailyContributions) lookupCalendar[day.date] = day.count;
      }

      const days: { date: string; count: number }[] = [];
      for (let d = new Date(startSunday); d <= endSaturday; d.setDate(d.getDate() + 1)) {
        const ts = String(Math.floor(d.getTime() / 1000));
        const dateStr = ymd(d);
        const count = lookupCalendar[ts] ?? lookupCalendar[dateStr] ?? 0;
        days.push({ date: dateStr, count });
      }

      for (let w = 0; w < Math.ceil(days.length / 7); w++) {
        finalWeeks.push(days.slice(w * 7, w * 7 + 7));
      }
    }

    const allDays = finalWeeks.flat().filter(Boolean);
    allDays.forEach(d => {
      total += d.count;
      if (d.count > 0) {
        active++;
        currentStreak++;
        if (currentStreak > maxStreak) maxStreak = currentStreak;
      } else {
        currentStreak = 0;
      }
      if (d.count > maxCount) maxCount = d.count;
    });

    return {
      weeks: finalWeeks,
      maxCount,
      computedTotal: total,
      computedActive: active,
      computedStreak: maxStreak,
    };
  }, [calendar, endDate, githubContributions, hackerrankHeatmap, leetcodeHeatmap, selectedYear, startDate]);

  const total = propTotal ?? (leetcodeHeatmap ? leetcodeHeatmap.totalSubmissions : (hackerrankHeatmap ? hackerrankHeatmap.totalSubmissions : computedTotal));
  const activeDays = propActiveDays ?? (leetcodeHeatmap ? leetcodeHeatmap.activeDays : (hackerrankHeatmap ? hackerrankHeatmap.activeDays : computedActive));
  const maxStreak = propMaxStreak ?? (leetcodeHeatmap ? leetcodeHeatmap.longestStreak : (hackerrankHeatmap ? hackerrankHeatmap.longestStreak : computedStreak));
  const visiblePeriod = periodLabel ?? (selectedYear === 'Current' ? 'the past year' : selectedYear);

  const lastActiveWeek = useMemo(
    () => weeks.findLastIndex((week) => week.some((day) => day && day.count > 0)),
    [weeks],
  );

  // A year doesn't fit on a phone. Open on the most recent activity.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const end = lastActiveWeek < 0 ? 1 : (lastActiveWeek + 2) / weeks.length;
    el.scrollLeft = Math.min(end, 1) * el.scrollWidth - el.clientWidth;
  }, [weeks, lastActiveWeek]);

  const grid = useMemo(() => {
    const months: { label: string; col: number }[] = [];
    let lastMonth = -1;
    weeks.forEach((week, i) => {
      const day = week.find(Boolean);
      if (!day) return;
      const m = Number(day.date.split('-')[1]) - 1;
      if (m === lastMonth) return;
      lastMonth = m;
      // A month that starts within two columns of the previous label would
      // overlap it. The newer month wins.
      if (months.length && i - months[months.length - 1].col < 3) months.pop();
      months.push({ label: MONTHS[m], col: i });
    });

    // One grid for labels and cells: column 1 holds weekdays, row 1 holds
    // months. Cells grow to fill the section and stop shrinking at 11px.
    return (
      <div
        aria-hidden
        className="grid gap-[3px]"
        style={{
          minWidth: 26 + weeks.length * 14,
          gridTemplateColumns: `26px repeat(${weeks.length}, minmax(11px, 16px))`,
          gridTemplateRows: '18px repeat(7, auto)',
        }}
      >
        {months.map(({ label: month, col }) => (
          <span
            key={col}
            className="whitespace-nowrap text-[11px] leading-none text-muted-foreground"
            style={{ gridRow: 1, gridColumn: `${col + 2} / span ${Math.min(3, weeks.length - col)}` }}
          >
            {month}
          </span>
        ))}
        {DAYS.map((day, i) => day && (
          <span
            key={day}
            className="self-center text-[10px] leading-none text-muted-foreground"
            style={{ gridColumn: 1, gridRow: i + 2 }}
          >
            {day}
          </span>
        ))}
        {weeks.flatMap((week, wi) => week.map((day, di) => day && (
          <span
            key={day.date}
            data-date={day.date}
            data-count={day.count}
            className="aspect-square rounded-[3px] hover:outline hover:outline-1 hover:outline-foreground"
            style={{ gridColumn: wi + 2, gridRow: di + 2, background: LEVELS[levelFor(day.count, maxCount)] }}
          />
        )))}
      </div>
    );
  }, [weeks, maxCount]);

  const trackPointer = (e: React.PointerEvent) => {
    const { date, count } = (e.target as HTMLElement).dataset;
    const rect = gridWrapRef.current?.getBoundingClientRect();
    if (!date || !rect) return setHovered(null);
    // Keep the tooltip inside the section at both edges.
    const x = Math.min(Math.max(e.clientX - rect.left, 80), rect.width - 80);
    setHovered({ date, count: Number(count), x, y: e.clientY - rect.top });
  };

  const facts = [
    `${activeDays.toLocaleString()} active day${activeDays === 1 ? '' : 's'}`,
    `${maxStreak.toLocaleString()}d longest streak`,
    maxCount > 0 && `busiest day ${maxCount.toLocaleString()}`,
  ].filter(Boolean);

  return (
    <div>
      <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          {total > 0 ? (
            <>
              <p className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                <span className="font-pixel text-3xl leading-none text-foreground">{total.toLocaleString()}</span>
                <span className="text-sm text-muted-foreground">{label} in {visiblePeriod}</span>
              </p>
              <p className="mt-2.5 font-mono text-[11px] text-muted-foreground">{facts.join(' · ')}</p>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">No {label} in {visiblePeriod}.</p>
          )}
        </div>

        {/* Year selector: mono text buttons, underline for the active year */}
        {availableYears.length > 1 && (
          <div className="flex flex-wrap gap-x-4 gap-y-1" role="group" aria-label="Year">
            {availableYears.map(y => (
              <button
                key={y}
                type="button"
                aria-pressed={y === selectedYear}
                onClick={() => setSelectedYear(y)}
                className={cn(
                  'border-b py-1.5 font-mono text-[11px] tracking-[0.12em] transition-colors',
                  y === selectedYear
                    ? 'border-primary text-primary'
                    : 'border-transparent text-muted-foreground hover:text-foreground',
                )}
              >
                {y}
              </button>
            ))}
          </div>
        )}
      </div>

      <div ref={gridWrapRef} className="relative">
        <div
          ref={scrollRef}
          role="group"
          tabIndex={0}
          aria-label={`Activity calendar: ${total.toLocaleString()} ${label} in ${visiblePeriod}, ${facts.join(', ')}`}
          className="-m-1 overflow-x-auto p-1"
          onPointerMove={trackPointer}
          onPointerDown={trackPointer}
          onPointerLeave={() => setHovered(null)}
          onScroll={() => setHovered(null)}
        >
          {grid}
        </div>

        <div className="mt-3 flex items-center justify-end gap-1.5 text-[11px] text-muted-foreground" aria-hidden>
          <span>Less</span>
          {LEVELS.map((c) => (
            <span key={c} className="size-[11px] rounded-[3px]" style={{ background: c }} />
          ))}
          <span>More</span>
        </div>

        {hovered && (
          <div
            className="pointer-events-none absolute z-50 min-w-[150px] -translate-x-1/2 -translate-y-full rounded-lg border border-border bg-popover px-3 py-2 shadow-xl shadow-black/50"
            style={{ left: hovered.x, top: hovered.y - 10 }}
          >
            <p className="text-[11px] text-muted-foreground">
              {new Date(`${hovered.date}T00:00:00`).toLocaleDateString(undefined, {
                weekday: 'short', year: 'numeric', month: 'short', day: 'numeric',
              })}
            </p>
            <p className="font-mono text-sm text-foreground">
              {hovered.count.toLocaleString()}{' '}
              <span className="text-[11px] text-muted-foreground">
                {hovered.count === 1 ? label.replace(/s$/, '') : label}
              </span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
