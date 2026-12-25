// Calendar days as YYYY-MM-DD strings. The stats APIs report whole UTC days, so
// the math stays in UTC and never depends on where the viewer is.

const DAY_MS = 86_400_000

/** Today in UTC, which is the last day the APIs can report. */
export function todayIso() {
  return new Date().toISOString().slice(0, 10)
}

export function addDays(day: string, count: number) {
  return new Date(Date.parse(day) + count * DAY_MS).toISOString().slice(0, 10)
}

/** 0 is Sunday. */
export function weekday(day: string) {
  return new Date(day).getUTCDay()
}

/** Every day from start to end, both included. */
export function daysBetween(start: string, end: string) {
  const days: string[] = []
  for (let day = start; day <= end; day = addDays(day, 1)) days.push(day)
  return days
}

export function formatDay(day: string) {
  return new Date(day).toLocaleDateString(undefined, {
    weekday: 'short', year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC',
  })
}
