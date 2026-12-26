import { useState } from 'react'
import { useParams } from '@tanstack/react-router'
import { SeoHead } from '@/components/SeoHead'
import { ExternalLink } from 'lucide-react'
import { useTUFDetail, useTUFHeatmap } from '../hooks/usePlatform'
import { UniversalHeatmap } from '../components/UniversalHeatmap'
import { ActivityFilterBar } from '../components/ActivityFilterBar'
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

const ACCENT = PLATFORM_ACCENT.tuf

const DIFFICULTIES = [
  { key: 'easy' as const, color: 'var(--difficulty-easy)', label: 'Easy' },
  { key: 'medium' as const, color: 'var(--difficulty-medium)', label: 'Medium' },
  { key: 'hard' as const, color: 'var(--difficulty-hard)', label: 'Hard' },
]

const HEATMAP_RANGES = [
  { value: 'last_365', label: 'Last 365 days' },
  { value: 'year', label: 'By year' },
] as const

export function TUFPage() {
  const { username } = useParams({ from: '/tuf/$username' })
  const [heatmapRange, setHeatmapRange] = useState<'all' | 'last_365' | 'year'>('last_365')
  const [selectedYear, setSelectedYear] = useState(new Date().getUTCFullYear())

  const { data: card, isLoading, error, refetch, isFetching: retrying } = useTUFDetail(username)
  const { data: heatmapData } = useTUFHeatmap(username, {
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

  if (isLoading) return (
    <>
      <SeoHead title={`${username} | takeUforward Profile`} url={`https://codetrace.xyz/tuf/${username}`} />
      <div className="mx-auto max-w-5xl px-4 py-8">
        <AppHeader />
        <div className="mt-6"><DetailSkeleton /></div>
      </div>
    </>
  )

  if (error || !card) return (
    <>
      <SeoHead title={`${username} | takeUforward Profile`} url={`https://codetrace.xyz/tuf/${username}`} />
      <div className="mx-auto max-w-5xl px-4 py-8">
        <AppHeader />
        <DetailError
          platform="tuf"
          username={username}
          error={error}
          onRetry={() => void refetch()}
          retrying={retrying}
        />
      </div>
    </>
  )

  const { profile, stats } = card
  const easy = stats.byDifficulty.easy ?? 0
  const medium = stats.byDifficulty.medium ?? 0
  const hard = stats.byDifficulty.hard ?? 0
  const difficultyTotal = easy + medium + hard
  const difficultyCounts = { easy, medium, hard }
  const completion = stats.totalQuestions && stats.totalQuestions > 0
    ? Math.round((stats.totalSolved / stats.totalQuestions) * 100)
    : null

  const socialLinks = [
    { label: 'GitHub', url: profile.social.github },
    { label: 'Twitter', url: profile.social.twitter },
    { label: 'LinkedIn', url: profile.social.linkedin },
    ...profile.websites.slice(0, 3).map((url, index) => ({ label: `Site ${index + 1}`, url })),
  ].filter((link) => !!link.url)

  const heatmapCalendar: Record<string, number> = {}
  if (heatmapData?.heatmap) {
    for (const entry of heatmapData.heatmap) heatmapCalendar[entry.date] = entry.count
  }

  const heatmapPeriodLabel = heatmapRange === 'year'
    ? String(selectedYear)
    : heatmapRange === 'all'
      ? 'all recorded activity'
      : 'the last 365 days'

  const subtitleParts = [profile.displayName, profile.institution].filter(Boolean)

  return (
    <>
      <SeoHead
        title={`${username} | takeUforward Profile`}
        description={`takeUforward DSA progress for ${username}: sheet completion, topic breakdown, and streak tracking.`}
        url={`https://codetrace.xyz/tuf/${username}`}
      />
      <div className="mx-auto max-w-5xl px-4 py-8">
      <AppHeader />

      <PageHero
        platform="tuf"
        title={username}
        subtitle={subtitleParts.length > 0 ? subtitleParts.join(' · ') : undefined}
        avatarSrc={profile.avatar ?? undefined}
        avatarFallback={profile.displayName ?? username}
        stats={[
          { value: stats.totalSolved, label: 'Problems solved' },
          ...(stats.totalQuestions ? [{ value: stats.totalQuestions, label: 'In TUF DSA' }] : []),
        ]}
      />

      <SectionGroup>
        <Section title="DSA progress" accent={ACCENT}>
          <StatBand
            stats={[
              ...(completion != null ? [{ value: completion, label: 'Completed', suffix: '%' }] : []),
              { value: card.heatmap.totalActiveDays, label: 'Active days' },
              { value: card.heatmap.currentStreak, label: 'Current streak', suffix: 'd' },
              { value: card.heatmap.longestStreak, label: 'Longest streak', suffix: 'd' },
            ]}
          />

          {difficultyTotal > 0 && (
            <div className="border-t border-border pt-5">
              <DifficultyBreakdown rows={DIFFICULTIES.map(({ key, color, label }) => ({ label, color, solved: difficultyCounts[key] }))} />
            </div>
          )}
        </Section>

        {(profile.displayName || profile.institution || socialLinks.length > 0) && (
          <Section title="Profile" accent={ACCENT}>
            {profile.institution && (
              <div className="flex items-center gap-2 text-sm font-mono text-muted-foreground">
                <span>Institution</span>
                <span className="text-foreground">{profile.institution}</span>
              </div>
            )}
            {socialLinks.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {socialLinks.map((link) => (
                  <a
                    key={`${link.label}-${link.url}`}
                    href={link.url!}
                    target="_blank"
                    rel="noreferrer"
                    className="link-quiet inline-flex items-center gap-1.5 rounded-full border border-border bg-background/60 px-3 py-1.5 text-[11px] font-mono text-muted-foreground hover:border-primary/30 hover:text-primary"
                  >
                    {link.label}
                    <ExternalLink className="size-3" />
                  </a>
                ))}
              </div>
            )}
          </Section>
        )}

        {stats.topicAnalysis.length > 0 && (
          <Section title="Topics" accent={ACCENT}>
            <div className="flex flex-wrap gap-2">
              {stats.topicAnalysis.map((topic) => (
                <span
                  key={topic.topic}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/60 px-3 py-1.5 text-[11px] font-mono text-muted-foreground"
                >
                  {topic.topic}
                  <span className="text-foreground tnum">{topic.count}</span>
                </span>
              ))}
            </div>
          </Section>
        )}

        {heatmapData && ((heatmapData.availableYears?.length ?? 0) > 0 || Object.keys(heatmapCalendar).length > 0) && (
          <Section title="Activity" accent={ACCENT}>
            <ActivityFilterBar
              options={[...HEATMAP_RANGES]}
              value={heatmapRange}
              onValueChange={(value) => handleHeatmapRangeChange(value as 'all' | 'last_365' | 'year')}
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
              maxStreak={heatmapData.longestStreak}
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
