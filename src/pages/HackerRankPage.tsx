import { useState } from 'react'
import { useParams } from '@tanstack/react-router'
import { SeoHead } from '@/components/SeoHead'
import { ExternalLink } from 'lucide-react'
import { useHackerRankDetail, useHackerRankHeatmap } from '../hooks/usePlatform'
import { UniversalHeatmap } from '../components/UniversalHeatmap'
import { ActivityFilterBar } from '../components/ActivityFilterBar'
import { RatingChart } from '../components/RatingChart'
import { Badge } from '@/components/ui/badge'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table'
import { formatDisplayDate } from '@/lib/utils'
import { Section, SectionGroup } from '../components/Section'
import { PageHero } from '../components/PageHero'
import { AppHeader } from '../components/AppHeader'
import { AppFooter } from '../components/AppFooter'
import { PLATFORM_ACCENT } from '../components/platformMeta'
import { StatBand } from '../components/StatBand'
import { DifficultyBreakdown } from '../components/DifficultyBreakdown'
import { MetricTile } from '../components/MetricTile'
import { RatingDelta } from '../components/RatingDelta'
import { BadgeGrid } from '../components/BadgeGrid'
import { DetailError } from '../components/DetailError'
import { DetailSkeleton } from '../components/DetailSkeleton'

const ACCENT = PLATFORM_ACCENT.hackerrank

const HEATMAP_VIEWS = [
  { value: 'last_365', label: 'Last 365 days' },
  { value: 'year', label: 'By year' },
] as const

function formatRank(value?: number | null) {
  return value && value > 0 ? `#${value.toLocaleString()}` : 'n/a'
}

export function HackerRankPage() {
  const { username } = useParams({ from: '/hackerrank/$username' })
  const [heatmapView, setHeatmapView] = useState<'all' | 'last_365' | 'year'>('last_365')
  const [selectedYear, setSelectedYear] = useState(new Date().getUTCFullYear())

  const { data, isLoading, error, refetch, isFetching: retrying } = useHackerRankDetail(username)
  const { data: heatmapData } = useHackerRankHeatmap(username, {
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

  const heatmapPeriodLabel =
    heatmapView === 'year' ? String(selectedYear) : heatmapView === 'all' ? 'all time' : 'the past year'

  if (isLoading) return (
    <>
      <SeoHead title={`${username} | HackerRank Profile`} url={`https://codetrace.xyz/hackerrank/${username}`} />
      <div className="mx-auto max-w-5xl px-4 py-8">
        <AppHeader />
        <div className="mt-6"><DetailSkeleton /></div>
      </div>
    </>
  )

  if (error || !data) return (
    <>
      <SeoHead title={`${username} | HackerRank Profile`} url={`https://codetrace.xyz/hackerrank/${username}`} />
      <div className="mx-auto max-w-5xl px-4 py-8">
        <AppHeader />
        <DetailError
          platform="hackerrank"
          username={username}
          error={error}
          onRetry={() => void refetch()}
          retrying={retrying}
        />
      </div>
    </>
  )

  const { contestInfo } = data
  const hasDifficultyBreakdown = data.totalEasy > 0 || data.totalMedium > 0 || data.totalHard > 0
  const totalSubmissions = Object.values(data.submissionCalendar).reduce((sum, count) => sum + Number(count || 0), 0)

  const attended = contestInfo?.contestHistory.filter(c => c.attended) ?? []
  const contestRatingHistory = attended.map((c, i) => ({
    contestId: i,
    contestName: c.contest.title,
    rank: c.ranking,
    ratingUpdateTimeSeconds: c.contest.startTime || undefined,
    newRating: Math.round(c.rating),
    oldRating: Math.round(attended[i - 1]?.rating ?? c.rating),
  }))

  const socialLinks = [
    { label: 'GitHub', url: data.githubUrl },
    { label: 'Twitter', url: data.twitterUrl },
    { label: 'LinkedIn', url: data.linkedinUrl },
    ...(data.profile?.websites ?? []).slice(0, 3).map((url, index) => ({ label: `Site ${index + 1}`, url })),
  ].filter(link => !!link.url)

  const practiceScoreRows = data.submitStats?.acSubmissionNum.filter(row => row.difficulty !== 'All') ?? []
  const attemptRows = data.submitStats?.totalSubmissionNum ?? []
  const submissionPanels = [
    { title: 'Practice scores', rows: practiceScoreRows, kind: 'score' },
    { title: 'All attempts', rows: attemptRows, kind: 'attempts' },
  ].filter(panel => panel.rows.length > 0)

  const heroBadges = (
    <>
      {(data.profile?.starRating ?? 0) > 0 && (
        <Badge variant="outline" className="text-[11px] font-mono">{data.profile?.starRating} ★</Badge>
      )}
      {data.activeBadge && (
        <Badge variant="outline" className="border-primary/30 text-[11px] font-mono text-primary">
          Active: {data.activeBadge.displayName}
        </Badge>
      )}
    </>
  )

  return (
    <>
      <SeoHead
        title={`${username} | HackerRank Profile`}
        description={`HackerRank stats for ${username}: badges, certifications, and solved problems.`}
        url={`https://codetrace.xyz/hackerrank/${username}`}
      />
      <div className="mx-auto max-w-5xl px-4 py-8">
      <AppHeader />

      <PageHero
        platform="hackerrank"
        title={username}
        subtitle={data.profile?.realName && data.profile.realName !== username ? data.profile.realName : undefined}
        avatarSrc={data.profile?.userAvatar}
        avatarFallback={username}
        badges={heroBadges}
        stats={[
          { value: data.totalSolved, label: 'Challenges solved' },
          { value: data.practiceScore, label: 'Practice score' },
        ]}
      />

      <SectionGroup>
        <Section title="Overview" accent={ACCENT}>
          <StatBand
            stats={[
              { value: totalSubmissions || null, label: 'Attempts' },
              { value: data.ranking || null, label: 'Best track rank', prefix: '#' },
              { value: data.reputation, label: 'Reputation' },
              ...(contestInfo ? [{ value: contestInfo.attendedContestsCount, label: 'Contests' }] : []),
            ]}
          />
          {data.profile && (data.profile.countryName || data.profile.company || data.profile.school || data.profile.skillTags?.length > 0) && (
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border pt-4 text-sm text-muted-foreground">
              {data.profile.countryName && <span>{data.profile.countryName}</span>}
              {data.profile.company && <span>{data.profile.company}</span>}
              {data.profile.school && <span>{data.profile.school}</span>}
              {data.profile.skillTags?.slice(0, 6).map(tag => (
                <Badge key={tag} variant="outline" className="text-xs font-mono">{tag}</Badge>
              ))}
            </div>
          )}
        </Section>

        {(data.profile || data.contributions || socialLinks.length > 0 || contestInfo) && (
          <Section title="Profile" accent={ACCENT}>
            <div className="grid items-start gap-5 lg:grid-cols-[1.15fr_0.85fr]">
              <div className="pt-1">
                <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">
                  {data.profile?.aboutMe?.trim() || 'No bio on HackerRank.'}
                </p>
                {data.profile?.birthday && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Birthday {formatDisplayDate(data.profile.birthday, { month: 'short', day: 'numeric' })}
                  </p>
                )}

                {socialLinks.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {socialLinks.map(link => (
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
              </div>

              {contestInfo && (contestInfo.globalRanking > 0 || contestInfo.badge) && (
                <div className="grid grid-cols-2 gap-3">
                  {contestInfo.globalRanking > 0 && <MetricTile value={formatRank(contestInfo.globalRanking)} label="Contest rank" />}
                  {contestInfo.badge && <MetricTile value={contestInfo.badge.name} label="Contest badge" />}
                </div>
              )}
            </div>
          </Section>
        )}

        {hasDifficultyBreakdown && (
          <Section title="Problems by difficulty" accent={ACCENT}>
            <DifficultyBreakdown
              rows={[
                { label: 'Easy', solved: data.easySolved, total: data.totalEasy, color: 'var(--difficulty-easy)' },
                { label: 'Medium', solved: data.mediumSolved, total: data.totalMedium, color: 'var(--difficulty-medium)' },
                { label: 'Hard', solved: data.hardSolved, total: data.totalHard, color: 'var(--difficulty-hard)' },
              ]}
            />
          </Section>
        )}

        {heatmapData ? (
          <Section title="Activity" accent={ACCENT}>
            <ActivityFilterBar
              options={[...HEATMAP_VIEWS]}
              value={heatmapView}
              onValueChange={value => handleHeatmapViewChange(value as 'all' | 'last_365' | 'year')}
              years={heatmapView === 'year' ? availableHeatmapYears : []}
              selectedYear={heatmapView === 'year' ? selectedYear : null}
              onYearChange={setSelectedYear}
            />
            <UniversalHeatmap
              hackerrankHeatmap={heatmapData}
              startDate={heatmapData.startDate || undefined}
              endDate={heatmapData.endDate || undefined}
              periodLabel={heatmapPeriodLabel}
            />
          </Section>
        ) : Object.keys(data.submissionCalendar).length > 0 ? (
          <Section title="Activity" accent={ACCENT}>
            <UniversalHeatmap calendar={data.submissionCalendar} />
          </Section>
        ) : null}

        {submissionPanels.length > 0 && (
          <Section title="Submissions" accent={ACCENT}>
            <div className="grid gap-5 md:grid-cols-2">
              {submissionPanels.map(panel => (
                <div key={panel.title} className="tile flex flex-col gap-3 px-4 py-4">
                  <div className="text-sm font-mono text-foreground">{panel.title}</div>
                  <div className="space-y-2">
                    {panel.rows.map(row => {
                      const isScorePanel = panel.kind === 'score'
                      const secondary = isScorePanel
                        ? row.rank && row.rank > 0 ? `${formatRank(row.rank)} track rank` : 'track score'
                        : `${row.count.toLocaleString()} total`
                      const value = isScorePanel ? row.count : row.submissions
                      const label = isScorePanel ? 'score' : 'submissions'

                      return (
                        <div key={`${panel.title}-${row.difficulty}`} className="flex items-center justify-between gap-3 border-b border-border/40 py-2 last:border-b-0">
                          <div>
                            <div className="text-xs font-mono text-foreground">{row.difficulty}</div>
                            <div className="text-[11px] text-muted-foreground">{secondary}</div>
                          </div>
                          <div className="text-right">
                            <div className="text-sm font-mono text-primary tnum">{value.toLocaleString()}</div>
                            <div className="text-[11px] text-muted-foreground">{label}</div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          </Section>
        )}

        {contestRatingHistory.length > 1 && (
          <Section title="Contest rating" note={`${contestRatingHistory.length} contests`} accent={ACCENT}>
            <RatingChart history={contestRatingHistory} height={190} color={ACCENT} />
          </Section>
        )}

        {attended.length > 0 && (
          <Section title="Contest history" note={attended.length > 20 ? `latest 20 of ${attended.length}` : undefined} accent={ACCENT}>
            <Table className="editorial-table">
              <TableHeader>
                <TableRow>
                  <TableHead className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Contest</TableHead>
                  <TableHead className="text-right font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Rank</TableHead>
                  <TableHead className="text-right font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Solved</TableHead>
                  <TableHead className="text-right font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Rating</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {attended.slice(-20).reverse().map((c, i) => {
                  const previous = attended[attended.length - 2 - i]
                  const delta = previous ? Math.round(c.rating) - Math.round(previous.rating) : null
                  return (
                    <TableRow key={c.contest.title + c.contest.startTime}>
                      <TableCell className="max-w-[8.5rem] truncate text-foreground sm:max-w-[28rem]" title={c.contest.title}>{c.contest.title}</TableCell>
                      <TableCell className="text-right font-mono text-muted-foreground tnum">{c.ranking.toLocaleString()}</TableCell>
                      <TableCell className="text-right font-mono text-muted-foreground tnum">{c.problemsSolved}/{c.totalProblems}</TableCell>
                      <TableCell className="text-right font-mono">
                        <span className="text-foreground tnum">{Math.round(c.rating).toLocaleString()}</span>
                        {delta !== null && <RatingDelta delta={delta} className="ml-2 inline-block w-9" />}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </Section>
        )}

        {data.recentSubmissions.length > 0 && (
          <Section title="Recent challenges" note={String(data.recentSubmissions.length)} accent={ACCENT}>
            <Table className="editorial-table">
              <TableHeader>
                <TableRow>
                  <TableHead className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Challenge</TableHead>
                  <TableHead className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Status</TableHead>
                  <TableHead className="text-right font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Activity</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.recentSubmissions.map(submission => (
                  <TableRow key={`${submission.titleSlug}-${submission.timestamp}`}>
                    <TableCell className="max-w-[9rem] truncate text-foreground sm:max-w-[28rem]" title={submission.title}>{submission.title}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-[11px]">{submission.statusDisplay}</Badge>
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs text-muted-foreground">
                      {submission.timestamp > 0
                        ? new Date(submission.timestamp * 1000).toLocaleString('en', {
                            month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
                          })
                        : 'Unknown'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Section>
        )}

        {(data.badges.length > 0 || data.upcomingBadges.length > 0) && (
          <Section title="Badges" accent={ACCENT}>
            <BadgeGrid
              active={data.activeBadge ?? undefined}
              badges={data.badges}
              upcoming={data.upcomingBadges.map(b => ({ id: b.name, ...b }))}
            />
          </Section>
        )}
      </SectionGroup>

      <AppFooter />
    </div>
    </>
  )
}
