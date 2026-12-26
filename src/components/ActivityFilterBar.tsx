import { cn } from '@/lib/utils';

interface ActivityFilterOption {
  value: string;
  label: string;
}

interface Props {
  options: ActivityFilterOption[];
  value: string;
  onValueChange: (value: string) => void;
  years?: number[];
  selectedYear?: number | null;
  onYearChange?: (year: number) => void;
  /** Facts the heatmap header doesn't already show. */
  meta?: (string | null | undefined | false)[];
}

const buttonClass = (active: boolean) =>
  cn(
    'border-b py-1.5 font-mono text-[11px] uppercase tracking-[0.12em] transition-colors',
    active
      ? 'border-primary text-primary'
      : 'border-transparent text-muted-foreground hover:text-foreground',
  );

/** Time-window controls for the detail-page heatmaps: mono text buttons with an
 *  underline for the active state, matching the unified profile. */
export function ActivityFilterBar({
  options,
  value,
  onValueChange,
  years = [],
  selectedYear,
  onYearChange,
  meta = [],
}: Props) {
  const showYears = years.length > 0 && selectedYear != null && onYearChange;
  const facts = meta.filter(Boolean);

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-2">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1" role="group" aria-label="Time window">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={option.value === value}
            onClick={() => onValueChange(option.value)}
            className={buttonClass(option.value === value)}
          >
            {option.label}
          </button>
        ))}

        {showYears && (
          <>
            <span className="h-3 w-px bg-border" />
            {years.map((year) => (
              <button
                key={year}
                type="button"
                aria-pressed={year === selectedYear}
                onClick={() => onYearChange(year)}
                className={buttonClass(year === selectedYear)}
              >
                {year}
              </button>
            ))}
          </>
        )}
      </div>

      {facts.length > 0 && (
        <p className="font-mono text-[11px] text-muted-foreground">{facts.join(' · ')}</p>
      )}
    </div>
  );
}
