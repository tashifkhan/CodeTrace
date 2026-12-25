import { useState } from 'react'
import { useParams } from '@tanstack/react-router'
import { SeoHead } from '@/components/SeoHead'
import { useCodeChefStats, useCodeChefRating, useCodeChefHeatmap } from '../hooks/usePlatform'
import { UniversalHeatmap } from '../components/UniversalHeatmap'
import { RatingChart } from '../components/RatingChart'
import { ActivityFilterBar } from '../components/ActivityFilterBar'
import { Badge } from '@/components/ui/badge'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table'
import { formatDisplayDate } from '@/lib/utils'
import { Section, SectionGroup } from '../components/Section'
import { PageHero } from '../components/PageHero'
import { AppHeader } from '../components/AppHeader'
import { AppFooter } from '../components/AppFooter'
import { PLATFORM_ACCENT } from '../components/platformMeta'
import { StatBand } from '../components/StatBand'
import { MetricTile } from '../components/MetricTile'
import { DetailError } from '../components/DetailError'
import { DetailSkeleton } from '../components/DetailSkeleton'

const ACCENT = PLATFORM_ACCENT.codechef
const CHEF_GRADIENT = 'linear-gradient(90deg, var(--platform-codechef), #c98b3f)'

const HEATMAP_VIEWS = [
  { value: 'last_365', label: 'Last 365 days' },
  { value: 'year', label: 'By year' },
] as const

export function CodeChefPage() {
  const { username } = useParams({ from: '/codechef/$username' })
  const [heatmapView, setHeatmapView] = useState<'all' | 'last_365' | 'year'>('last_365')
  const [selectedYear, setSelectedYear] = useState(new Date().getUTCFullYear())

  const { data: profileData, isLoading: profileLoading, error: profileError, refetch: refetchProfile, isFetching: profileFetching } = useCodeChefStats(username)
  const { data: ratingData, isLoading: ratingLoading, error: ratingError, refetch: refetchRating } = useCodeChefRating(username)
  const { data: heatmapData, isLoading: heatmapLoading, error: heatmapError, refetch: refetchHeatmap } = useCodeChefHeatmap(username, {
    view: heatmapView,
    year: heatmapView === 'year' ? selectedYear : null,
  })

  const availableHeatmapYears = heatmapData?.availableYears ?? []

  function handleHeatmapViewChange(value: 'all' | 'last_365' | 'year') {
    setHeatmapView(value)
    if (value === 'year' && availableHeatmapYears.length > 0 && !availableHeatmapYears.includes(selectedYear)) {
      setSelectedYear(availableHeatmapYears[0])
    }
  }

  const isLoading = profileLoading || ratingLoading || heatmapLoading

  if (isLoading) return (
    <>
      <SeoHead title={`${username} | CodeChef Profile`} url={`https://codetrace.xyz/codechef/${username}`} />
      <div className="mx-auto max-w-5xl px-4 py-8">
        <AppHeader />
        <div className="mt-6"><DetailSkeleton /></div>
      </div>
    </>
  )

  const allErrors = profileError || ratingError || heatmapError

  if (allErrors || !profileData || !ratingData || !heatmapData) return (
    <>
      <SeoHead title={`${username} | CodeChef Profile`} url={`https://codetrace.xyz/codechef/${username}`} />
      <div className="mx-auto max-w-5xl px-4 py-8">
        <AppHeader />
        <DetailError
          platform="codechef"
          username={username}
          error={allErrors}
          onRetry={() => { void refetchProfile(); void refetchRating(); void refetchHeatmap() }}
          retrying={profileFetching}
        />
      </div>
    </>
  )

  const profile = profileData.profile
  const contestHistory = profileData.contestHistory ?? []
  const perfByName = new Map<string, { ranking: number | null; problemsSolved: number | null }>()
  for (const c of contestHistory) {
    if (c.name) perfByName.set(c.name.trim(), { ranking: c.ranking, problemsSolved: c.problemsSolved })
  }

  const ratingHistory = ratingData.ratingData ?? []
  const ratingChartHistory = ratingHistory.map((point, index) => ({
    contestId: index,
    contestName: point.name,
    rank: Number(point.rank) || perfByName.get(point.name.trim())?.ranking || 0,
    date: point.end_date || undefined,
    oldRating: index === 0 ? Number(point.rating) || 0 : Number(ratingHistory[index - 1]?.rating) || 0,
    newRating: Number(point.rating) || 0,
  }))

  const chronological = [...contestHistory].sort((a, b) => (a.timestamp ?? 0) - (b.timestamp ?? 0))
  const debutRating = chronological.find(c => c.rating != null)?.rating ?? null
  // Same UTC day the contest table below shows.
  const debutTime = chronological.find(c => c.timestamp != null)?.timestamp ?? null
  const debutDate = debutTime != null ? new Date(debutTime * 1000).toISOString().slice(0, 10) : null
  const current = profile.currentRating ?? profile.highestRating ?? 0
  const peak = profile.highestRating ?? current
  const climb = debutRating != null ? current - debutRating : null
  const bestRank = contestHistory.reduce<number | null>(
    (min, c) => (c.ranking != null ? (min == null ? c.ranking : Math.min(min, c.ranking)) : min),
    null,
  )
  // The bar runs from 0 to the best rating so far.
  const bandMax = Math.max(current, peak, debutRating ?? 0) || 1
  const pct = (v: number) => `${Math.round((v / bandMax) * 100)}%`

  const yearly = [...(heatmapData.yearlyContributions ?? [])].sort((a, b) => b.year - a.year)
  const yearlyMax = Math.max(1, ...yearly.map(y => y.totalSubmissions))

  const calendar = (() => {
    const nextCalendar: Record<string, number> = {}
    for (const entry of heatmapData.heatMap ?? []) {
      const parts = entry.date.split('-')
      if (parts.length !== 3) continue
      const yyyy = parts[0]
      const mm = parts[1].padStart(2, '0')
      const dd = parts[2].padStart(2, '0')
      nextCalendar[`${yyyy}-${mm}-${dd}`] = entry.value
    }
    return nextCalendar
  })()

  const heatmapPeriodLabel = heatmapView === 'year'
    ? String(selectedYear)
    : heatmapView === 'all'
      ? 'all recorded activity'
      : 'the last 365 days'

  const heroBadges = profile.stars && (
    <Badge variant="outline" style={{ color: ACCENT, borderColor: `color-mix(in srgb, ${ACCENT} 30%, transparent)` }}>
      {profile.stars}
    </Badge>
  )

  const heroSubtitle = profile.countryName && (
    <span className="flex items-center gap-2">
      {profile.countryFlag && <img src={profile.countryFlag} alt="flag" className="h-3 rounded-[2px]" />}
      {profile.countryName}
    </span>
  )

  return (
    <>
      <SeoHead
        title={`${profileData.handle} | CodeChef Profile`}
        description={`CodeChef stats for ${profileData.handle}: rating, contests, and performance.`}
        url={`https://codetrace.xyz/codechef/${profileData.handle}`}
      />
      <div className="mx-auto max-w-5xl px-4 py-8">
      <AppHeader />

      <PageHero
        platform="codechef"
        title={profile.name || profileData.handle}
        subtitle={heroSubtitle}
        avatarSrc={profile.profile ?? undefined}
        avatarFallback={profileData.handle}
        badges={heroBadges}
        stats={[
          { value: profile.currentRating, label: 'Current rating' },
          { value: profile.highestRating, label: 'Peak rating' },
        ]}
      />

      <SectionGroup>
        <Section title="Overview" accent={ACCENT}>
          <StatBand
            stats={[
              { value: profile.totalSolved, label: 'Problems solved' },
              { value: profile.contestsCount, label: 'Contests' },
              ...(profile.globalRank != null ? [{ value: profile.globalRank, label: 'Global rank', prefix: '#' }] : []),
              ...(profile.countryRank != null ? [{ value: profile.countryRank, label: 'Country rank', prefix: '#' }] : []),
            ]}
          />
        </Section>

        {debutRating != null && (
          <Section title="Rating journey" accent={ACCENT}>
            <div className="flex flex-col gap-5">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <MetricTile
                  value={Math.round(debutRating).toLocaleString()}
                  label="First rating"
                  sub={debutDate ? formatDisplayDate(debutDate, { month: 'short', year: 'numeric' }) ?? undefined : undefined}
                />
                <MetricTile value={Math.round(peak).toLocaleString()} label="Peak rating" accent={ACCENT} />
                <MetricTile
                  value={climb != null ? `${climb >= 0 ? '+' : ''}${Math.round(climb).toLocaleString()}` : 'n/a'}
                  label="Change since first"
                  sub={chronological.length > 1 ? `over ${chronological.length} contests` : undefined}
                />
                <MetricTile
                  value={bestRank != null ? `#${bestRank.toLocaleString()}` : 'n/a'}
                  label="Best contest rank"
                />
              </div>

              <div className="flex flex-col gap-2 pt-1">
                <div className="relative h-2 rounded-full bg-secondary/60">
                  <div
                    className="absolute inset-y-0 left-0 rounded-full"
                    style={{ width: pct(current), background: CHEF_GRADIENT }}
                  />
                  <div
                    className="absolute -inset-y-1 w-0.5 -translate-x-1/2 bg-foreground"
                    style={{ left: pct(debutRating) }}
                    title={`First ${Math.round(debutRating)}`}
                  />
                  <div
                    className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background"
                    style={{ left: pct(current), background: ACCENT }}
                    title={`Current ${Math.round(current)}`}
                  />
                </div>
                <div className="relative flex justify-between font-mono text-[11px] text-muted-foreground">
                  <span>0</span>
                  <span
                    className="absolute -translate-x-1/2"
                    style={{ left: `clamp(3.5rem, ${pct(debutRating)}, calc(100% - 10.5rem))` }}
                  >
                    first {Math.round(debutRating).toLocaleString()}
                  </span>
                  <span>{current >= peak ? 'now, at peak' : 'peak'} {Math.round(peak).toLocaleString()}</span>
                </div>
              </div>
            </div>
          </Section>
        )}

        <Section title="Activity" accent={ACCENT}>
          <ActivityFilterBar
            options={[...HEATMAP_VIEWS]}
            value={heatmapView}
            onValueChange={value => handleHeatmapViewChange(value as 'all' | 'last_365' | 'year')}
            years={heatmapView === 'year' ? availableHeatmapYears : []}
            selectedYear={heatmapView === 'year' ? selectedYear : null}
            onYearChange={setSelectedYear}
            meta={[
              heatmapData.currentStreak > 0 && `${heatmapData.currentStreak}d current streak`,
              heatmapData.lastActiveDate && `Last active ${formatDisplayDate(heatmapData.lastActiveDate)}`,
            ]}
          />

          {heatmapData.heatMap.length > 0 ? (
            <UniversalHeatmap
              calendar={calendar}
              totalSubmissions={heatmapData.totalSubmissions}
              activeDays={heatmapData.totalActiveDays}
              maxStreak={heatmapData.longestStreak}
              startDate={heatmapData.firstActiveDate ?? undefined}
              endDate={heatmapData.lastActiveDate ?? undefined}
              periodLabel={heatmapPeriodLabel}
              label="submissions"
            />
          ) : (
            <div className="flex flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border px-4 py-12 text-center">
              <p className="font-mono text-sm text-muted-foreground">No submissions in {heatmapPeriodLabel}.</p>
              {availableHeatmapYears.length > 0 && (
                <p className="font-mono text-xs text-muted-foreground">
                  Try a year with activity ({availableHeatmapYears.join(', ')}).
                </p>
              )}
            </div>
          )}

          {yearly.length > 0 && (
            <>
              <div className="flex flex-col gap-3 border-t border-border pt-5">
                <span className="text-[11px] font-mono uppercase tracking-[0.12em] text-muted-foreground">Submissions by year</span>
                <div className="flex flex-col gap-2.5">
                  {yearly.map(y => (
                    <div key={y.year} className="flex items-center gap-3 text-xs font-mono">
                      <span className="w-10 shrink-0 text-muted-foreground">{y.year}</span>
                      <div className="relative h-2 flex-1 overflow-hidden rounded-full bg-secondary/60">
                        <div
                          className="absolute inset-y-0 left-0 rounded-full"
                          style={{ width: `${Math.max(4, (y.totalSubmissions / yearlyMax) * 100)}%`, background: CHEF_GRADIENT }}
                        />
                      </div>
                      <span className="w-28 shrink-0 text-right text-muted-foreground/80">
                        {y.totalSubmissions.toLocaleString()} in {y.activeDays}d
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </Section>

        {ratingChartHistory.length > 1 && (
          <Section title="Rating" note={`${ratingChartHistory.length} contests`} accent={ACCENT}>
            <RatingChart history={ratingChartHistory} height={210} color={ACCENT} />
          </Section>
        )}

        {ratingHistory.length > 0 && (
          <Section title="Contest history" note={ratingHistory.length > 20 ? `latest 20 of ${ratingHistory.length}` : undefined} accent={ACCENT}>
            <Table className="editorial-table">
              <TableHeader>
                <TableRow>
                  <TableHead className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Contest</TableHead>
                  <TableHead className="text-right font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Rank</TableHead>
                  <TableHead className="hidden text-right font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground sm:table-cell">Solved</TableHead>
                  <TableHead className="text-right font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Rating</TableHead>
                  <TableHead className="hidden text-right font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground sm:table-cell">Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {[...ratingHistory].reverse().slice(0, 20).map((point, i) => {
                  const date = formatDisplayDate(point.end_date, { month: 'short', day: 'numeric', year: '2-digit' })
                  const perf = point.name ? perfByName.get(point.name.trim()) : undefined
                  const ranking = point.rank || (perf?.ranking != null ? perf.ranking.toLocaleString() : null)
                  return (
                    <TableRow key={i}>
                      <TableCell>
                        <div className="max-w-[9.5rem] truncate text-foreground sm:max-w-[28rem]" title={point.name}>{point.name}</div>
                        {date && <div className="text-[11px] text-muted-foreground sm:hidden">{date}</div>}
                        {point.code !== point.name && <div className="text-[11px] text-muted-foreground">{point.code}</div>}
                      </TableCell>
                      <TableCell className="text-right font-mono text-muted-foreground tnum">{ranking ?? 'n/a'}</TableCell>
                      <TableCell className="hidden text-right font-mono text-muted-foreground tnum sm:table-cell">
                        {perf?.problemsSolved != null ? perf.problemsSolved : 'n/a'}
                      </TableCell>
                      <TableCell className="text-right font-mono font-medium tnum" style={{ color: point.color ? `color-mix(in oklab, ${point.color} 62%, white)` : undefined }}>
                        {Number(point.rating).toLocaleString()}
                      </TableCell>
                      <TableCell className="hidden text-right font-mono text-xs text-muted-foreground sm:table-cell">{date}</TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </Section>
        )}
      </SectionGroup>

      <AppFooter />
    </div>
    </>
  )
}
