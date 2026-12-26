import { useState } from 'react'
import { useParams } from '@tanstack/react-router'
import { SeoHead } from '@/components/SeoHead'
import { useGFGStats, useGFGProfile, useGFGHeatmap } from '../hooks/usePlatform'
import { UniversalHeatmap } from '../components/UniversalHeatmap'
import { ActivityFilterBar } from '../components/ActivityFilterBar'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { formatDisplayDate } from '@/lib/utils'
import { Section, SectionGroup } from '../components/Section'
import { PageHero } from '../components/PageHero'
import { AppHeader } from '../components/AppHeader'
import { AppFooter } from '../components/AppFooter'
import { PLATFORM_ACCENT } from '../components/platformMeta'
import { DifficultyBreakdown } from '../components/DifficultyBreakdown'
import { StatBand } from '../components/StatBand'
import { DetailError } from '../components/DetailError'
import { DetailSkeleton } from '../components/DetailSkeleton'

const ACCENT = PLATFORM_ACCENT.gfg

const DIFFICULTIES = [
  { key: 'School' as const, color: 'var(--difficulty-school)', label: 'School' },
  { key: 'Basic' as const, color: 'var(--difficulty-basic)', label: 'Basic' },
  { key: 'Easy' as const, color: 'var(--difficulty-easy)', label: 'Easy' },
  { key: 'Medium' as const, color: 'var(--difficulty-medium)', label: 'Medium' },
  { key: 'Hard' as const, color: 'var(--difficulty-hard)', label: 'Hard' },
]

const HEATMAP_RANGES = [
  { value: 'last_365', label: 'Last 365 days' },
  { value: 'year', label: 'By year' },
] as const

export function GFGPage() {
  const { username } = useParams({ from: '/gfg/$username' })
  const [heatmapRange, setHeatmapRange] = useState<'all' | 'last_365' | 'year'>('last_365')
  const [selectedYear, setSelectedYear] = useState(new Date().getUTCFullYear())

  const { data: stats, isLoading: statsLoading, error: statsError, refetch, isFetching: retrying } = useGFGStats(username)
  const { data: profile, isLoading: profileLoading } = useGFGProfile(username)
  const { data: heatmapData } = useGFGHeatmap(username, {
    view: heatmapRange,
    year: heatmapRange === 'year' ? selectedYear : null,
  })

  const availableHeatmapYears = heatmapData?.availableYears ?? []

  function handleHeatmapRangeChange(value: 'all' | 'last_365' | 'year') {
    setHeatmapRange(value)
    if (value === 'year' && availableHeatmapYears.length > 0 && !availableHeatmapYears.includes(selectedYear)) {
      setSelectedYear(availableHeatmapYears[0])
    }
  }

  const isLoading = statsLoading || profileLoading

  if (isLoading) return (
    <>
      <SeoHead title={`${username} | GeeksForGeeks Profile`} url={`https://codetrace.xyz/gfg/${username}`} />
      <div className="mx-auto max-w-5xl px-4 py-8">
        <AppHeader />
        <div className="mt-6"><DetailSkeleton /></div>
      </div>
    </>
  )

  if (statsError || !stats) return (
    <>
      <SeoHead title={`${username} | GeeksForGeeks Profile`} url={`https://codetrace.xyz/gfg/${username}`} />
      <div className="mx-auto max-w-5xl px-4 py-8">
        <AppHeader />
        <DetailError
          platform="gfg"
          username={username}
          error={statsError}
          onRetry={() => void refetch()}
          retrying={retrying}
        />
      </div>
    </>
  )

  const heatmapCalendar: Record<string, number> = {}
  if (heatmapData?.heatmap) {
    for (const entry of heatmapData.heatmap) {
      heatmapCalendar[entry.date] = entry.count
    }
  }

  const profileStats = profile ? [
    ...(Number(profile.codingScore) > 0 ? [{ value: Number(profile.codingScore), label: 'Coding score' }] : []),
    ...(Number(profile.monthlyScore) > 0 ? [{ value: Number(profile.monthlyScore), label: 'Monthly score' }] : []),
    ...(Number(profile.currentStreak) > 0 ? [{ value: Number(profile.currentStreak), label: 'Current streak', suffix: 'd' }] : []),
    ...(Number(profile.maxStreak) > 0 ? [{ value: Number(profile.maxStreak), label: 'Longest streak', suffix: 'd' }] : []),
  ] : []

  const heatmapPeriodLabel = heatmapRange === 'year'
    ? String(selectedYear)
    : heatmapRange === 'all'
      ? 'all recorded activity'
      : 'the last 365 days'

  return (
    <>
      <SeoHead
        title={`${username} | GeeksForGeeks Profile`}
        description={`GeeksForGeeks stats for ${username}: problems solved, coding score, and DSA progress.`}
        url={`https://codetrace.xyz/gfg/${username}`}
      />
      <div className="mx-auto max-w-5xl px-4 py-8">
      <AppHeader />

      <PageHero
        platform="gfg"
        title={username}
        subtitle={profile?.institute}
        avatarSrc={profile?.profilePicture}
        avatarFallback={username}
        stats={[{ value: stats.totalProblemsSolved, label: 'Problems solved' }]}
      />

      <SectionGroup>
        {profile && (profileStats.length > 0 || Number(profile.instituteRank) > 0) && (
          <Section title="Profile" accent={ACCENT}>
            <StatBand stats={profileStats} />
            {Number(profile.instituteRank) > 0 && (
              <>
                <Separator />
                <div className="flex items-center gap-2 text-sm font-mono text-muted-foreground">
                  <span>Institute rank</span>
                  <Badge variant="outline" className="text-primary">#{Number(profile.instituteRank)}</Badge>
                </div>
              </>
            )}
          </Section>
        )}

        <Section title="Problems by difficulty" accent={ACCENT}>
          {stats.totalProblemsSolved > 0 ? (
            <DifficultyBreakdown rows={DIFFICULTIES.map(({ key, color, label }) => ({ label, color, solved: stats[key] }))} />
          ) : (
            <p className="text-sm text-muted-foreground">No solved problems on GeeksForGeeks yet.</p>
          )}
        </Section>

        {heatmapData && ((heatmapData.availableYears?.length ?? 0) > 0 || Object.keys(heatmapCalendar).length > 0) && (
          <Section title="Activity" accent={ACCENT}>
            <ActivityFilterBar
              options={[...HEATMAP_RANGES]}
              value={heatmapRange}
              onValueChange={value => handleHeatmapRangeChange(value as 'all' | 'last_365' | 'year')}
              years={heatmapRange === 'year' ? availableHeatmapYears : []}
              selectedYear={heatmapRange === 'year' ? selectedYear : null}
              onYearChange={setSelectedYear}
              meta={[
                `${formatDisplayDate(heatmapData.fromDate)} to ${formatDisplayDate(heatmapData.toDate)}`,
              ]}
            />

            <UniversalHeatmap
              calendar={heatmapCalendar}
              totalSubmissions={heatmapData.totalSubmissions}
              activeDays={heatmapData.totalActiveDays}
              maxStreak={Number(profile?.maxStreak ?? 0)}
              startDate={heatmapData.fromDate}
              endDate={heatmapData.toDate}
              periodLabel={heatmapPeriodLabel}
            />
          </Section>
        )}
      </SectionGroup>

      <AppFooter />
    </div>
    </>
  )
}
