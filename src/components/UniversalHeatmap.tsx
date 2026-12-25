import { useEffect, useMemo, useState, useRef } from 'react';
import { addDays, daysBetween, formatDay, todayIso, weekday } from '@/lib/calendar';
import { useTouchDismiss } from '@/hooks/useTouchDismiss';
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

interface Day {
  date: string;
  count: number;
}

interface Selection extends Day {
  by: 'pointer' | 'touch' | 'keyboard';
  /** Tooltip position inside the wrapper. */
  x: number;
  y: number;
  /** Cell to outline, when no pointer is sitting on it. */
  cell?: { left: number; top: number; size: number };
}

const KEY_STEPS: Record<string, number> = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 };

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

  // One tooltip shows the selected day. The grid is memoized below, so moving
  // the selection doesn't redraw ~370 cells.
  const gridWrapRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<Selection | null>(null);
  useTouchDismiss(gridWrapRef, selected?.by === 'touch', setSelected);

  const { weeks, days, maxCount, computedTotal, computedActive, computedStreak } = useMemo(() => {
    let finalWeeks: (Day | null)[][] = [];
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
            const days: (Day | null)[] = new Array(7).fill(null);
            w.contributionDays.forEach(d => {
              days[weekday(d.date)] = { date: d.date, count: d.contributionCount };
            });
            return days;
          }
        );
      }
    } else {
      // Build an aligned week grid for the provided range, falling back
      // to the trailing year when no explicit range is available.
      const rangeEnd = endDate || todayIso();
      const rangeStart = startDate && endDate ? startDate : addDays(rangeEnd, -(51 * 7 + 6));

      // If we have leetcode/hackerrank heatmap data, construct a calendar record
      let lookupCalendar = calendar ?? {};
      if (leetcodeHeatmap) {
        lookupCalendar = {};
        for (const day of leetcodeHeatmap.dailyContributions) lookupCalendar[day.date] = day.count;
      } else if (hackerrankHeatmap) {
        lookupCalendar = {};
        for (const day of hackerrankHeatmap.dailyContributions) lookupCalendar[day.date] = day.count;
      }

      // Whole weeks, with blanks where the first and last week leave the range.
      const days = daysBetween(
        addDays(rangeStart, -weekday(rangeStart)),
        addDays(rangeEnd, 6 - weekday(rangeEnd)),
      ).map((date) => {
        if (date < rangeStart || date > rangeEnd) return null;
        // Some calendars are keyed by the UTC midnight timestamp instead.
        const count = lookupCalendar[date] ?? lookupCalendar[String(Date.parse(date) / 1000)] ?? 0;
        return { date, count };
      });

      for (let w = 0; w < Math.ceil(days.length / 7); w++) {
        finalWeeks.push(days.slice(w * 7, w * 7 + 7));
      }
    }

    const allDays = finalWeeks.flat().filter((day) => day !== null);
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
      days: allDays,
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

  const unitFor = (count: number) => (count === 1 ? label.replace(/s$/, '') : label);

  // Keep the tooltip inside the section at both edges.
  const clampX = (x: number, width: number) => Math.min(Math.max(x, 80), width - 80);

  const selectCell = (day: Day, by: 'touch' | 'keyboard') => {
    const wrap = gridWrapRef.current?.getBoundingClientRect();
    const cell = scrollRef.current?.querySelector(`[data-date="${day.date}"]`)?.getBoundingClientRect();
    if (!wrap || !cell) return;
    const left = cell.left - wrap.left, top = cell.top - wrap.top;
    setSelected({
      date: day.date, count: day.count, by,
      x: clampX(left + cell.width / 2, wrap.width), y: top,
      cell: { left, top, size: cell.width },
    });
  };

  const trackPointer = (e: React.PointerEvent) => {
    const { date, count } = (e.target as HTMLElement).dataset;
    const wrap = gridWrapRef.current?.getBoundingClientRect();
    if (!date || !wrap) return setSelected(null);
    if (e.pointerType === 'touch') return selectCell({ date, count: Number(count) }, 'touch');
    setSelected({
      date, count: Number(count), by: 'pointer',
      x: clampX(e.clientX - wrap.left, wrap.width), y: e.clientY - wrap.top,
    });
  };

  // Up and down move a day, left and right a week.
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') return setSelected(null);
    const step = KEY_STEPS[e.key];
    if ((!step && e.key !== 'Home' && e.key !== 'End') || days.length === 0) return;
    e.preventDefault();

    const from = selected ? days.findIndex((day) => day.date === selected.date) : -1;
    let next = from + (step ?? 0);
    if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = days.length - 1;
    // The first press lands on the latest active day.
    else if (from < 0) next = Math.max(days.findLastIndex((day) => day.count > 0), 0);
    const day = days[next];
    if (!day) return;

    const scroller = scrollRef.current;
    const cell = scroller?.querySelector<HTMLElement>(`[data-date="${day.date}"]`);
    if (scroller && cell) {
      const view = scroller.getBoundingClientRect(), box = cell.getBoundingClientRect();
      if (box.left < view.left || box.right > view.right) {
        scroller.scrollLeft += box.left - view.left - view.width / 2;
      }
    }
    selectCell(day, 'keyboard');
  };

  // A keyboard selection survives scrolling, so its outline follows the cell.
  const onScroll = () => {
    if (selected?.by === 'keyboard') selectCell(selected, 'keyboard');
    else setSelected(null);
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
          // "application" makes screen readers pass the arrow keys through.
          role="application"
          tabIndex={0}
          aria-label={`Activity calendar: ${total.toLocaleString()} ${label} in ${visiblePeriod}, ${facts.join(', ')}. Use the arrow keys to read each day.`}
          className="-m-1 overflow-x-auto p-1"
          onPointerMove={trackPointer}
          onPointerDown={trackPointer}
          onPointerLeave={(e) => { if (e.pointerType !== 'touch') setSelected(null); }}
          onScroll={onScroll}
          onKeyDown={onKeyDown}
          onBlur={() => setSelected(null)}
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

        {/* Always present, so screen readers announce each change. Pointer moves stay silent. */}
        <p role="status" className="sr-only">
          {selected?.by === 'keyboard'
            && `${formatDay(selected.date)}: ${selected.count.toLocaleString()} ${unitFor(selected.count)}`}
        </p>

        {selected?.cell && (
          <span
            aria-hidden
            className="pointer-events-none absolute rounded-[3px] outline outline-2 outline-foreground"
            style={{ left: selected.cell.left, top: selected.cell.top, width: selected.cell.size, height: selected.cell.size }}
          />
        )}

        {selected && (
          <div
            aria-hidden
            className="pointer-events-none absolute z-50 min-w-[150px] -translate-x-1/2 -translate-y-full rounded-lg border border-border bg-popover px-3 py-2 shadow-xl shadow-black/50"
            style={{ left: selected.x, top: selected.y - 10 }}
          >
            <p className="text-[11px] text-muted-foreground">{formatDay(selected.date)}</p>
            <p className="font-mono text-sm text-foreground">
              {selected.count.toLocaleString()}{' '}
              <span className="text-[11px] text-muted-foreground">{unitFor(selected.count)}</span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
