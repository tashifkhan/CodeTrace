import type { GitHubFullData, GitHubDetailData, PinnedRepo, GitHubPR, OrgContribution, GitHubContributions } from '../types/api'
import type { UnifiedCard } from '../types/unified'
import { fetchCard } from './cards'
import { mayRecover, type MaybeIncomplete } from '../lib/queryClient'
import { getJson, platformUrl } from './unifiedClient'
import {
  isContributions, isOrgs, isPinned, isProfileViews, isPullRequests, isStars, type Check,
} from './validate'

/** Fetch a legacy GitHub endpoint, tolerating failure so one broken
 *  sub-endpoint never blanks the whole profile page. `result` is marked
 *  incomplete when the endpoint may work next time. */
async function ghJSON<T>(
  username: string,
  path: string,
  isValid: Check,
  fallback: T,
  result: MaybeIncomplete,
): Promise<T> {
  try {
    return await getJson<T>(platformUrl('github', username, path), isValid)
  } catch (error) {
    if (mayRecover(error)) result.incomplete = true
    return fallback
  }
}

function githubFromCard(card: UnifiedCard): GitHubFullData {
  const totalCommits = card.stats.totalSolved
  return {
    profile: card.profile,
    heatmap: card.heatmap,
    stats: {
      topLanguages: card.stats.topicAnalysis.map((topic) => ({
        name: topic.topic,
        percentage: topic.count,
      })),
      totalCommits,
      longestStreak: card.heatmap.longestStreak,
      currentStreak: card.heatmap.currentStreak,
    },
    pinned: [],
    stars: { total_stars: 0, repositories: [] },
  }
}

export async function fetchGitHubStats(username: string): Promise<GitHubFullData> {
  // The unified card carries commits/languages/heatmap but not pinned repos or
  // star totals, so pull those alongside it for the dashboard card.
  const result: MaybeIncomplete = {}
  const [card, pinned, stars] = await Promise.all([
    fetchCard('github', username),
    ghJSON<PinnedRepo[]>(username, 'pinned', isPinned, [], result),
    ghJSON<GitHubFullData['stars']>(username, 'stars', isStars, { total_stars: 0, repositories: [] }, result),
  ])

  return {
    ...githubFromCard(card),
    pinned,
    stars,
    incomplete: card.incomplete || result.incomplete,
  }
}

export interface GitHubEngineering extends MaybeIncomplete {
  prsTotal: number
  prsMerged: number
  prsOpen: number
  stars: number
  orgs: number
}

/** Engineering figures the unified card doesn't carry (PRs, stars, orgs).
 *  The GitHub Stats API has no issues endpoint, so issues are not reported. */
export async function fetchGitHubEngineering(username: string): Promise<GitHubEngineering> {
  const result: MaybeIncomplete = {}
  const [prs, stars, orgs] = await Promise.all([
    ghJSON<GitHubPR[]>(username, 'prs', isPullRequests, [], result),
    ghJSON<GitHubFullData['stars']>(username, 'stars', isStars, { total_stars: 0, repositories: [] }, result),
    ghJSON<OrgContribution[]>(username, 'org-contributions', isOrgs, [], result),
  ])
  return {
    ...result,
    prsTotal: prs.length,
    prsMerged: prs.filter((p) => p.merged_at != null || p.state === 'merged').length,
    prsOpen: prs.filter((p) => p.state === 'open').length,
    stars: stars.total_stars,
    orgs: orgs.length,
  }
}

export async function fetchGitHubDetail(username: string): Promise<GitHubDetailData> {
  // Pull the development-platform detail the unified card doesn't carry.
  // (pinned + stars come through `fetchGitHubStats`.)
  const result: MaybeIncomplete = {}
  const [base, prs, orgContributions, profileViews, statsRaw] = await Promise.all([
    fetchGitHubStats(username),
    ghJSON<GitHubPR[]>(username, 'prs', isPullRequests, [], result),
    ghJSON<OrgContribution[]>(username, 'org-contributions', isOrgs, [], result),
    ghJSON<{ views: number }>(username, 'profile-views', isProfileViews, { views: 0 }, result),
    ghJSON<GitHubContributions | null>(username, 'stats', isContributions, null, result),
  ])

  // Year-keyed contribution calendar (drives the per-year heatmap + year selector).
  const contributions: GitHubContributions | null =
    statsRaw && statsRaw.contributions
      ? {
          contributions: statsRaw.contributions,
          totalCommits: statsRaw.totalCommits ?? base.stats.totalCommits,
          longestStreak: statsRaw.longestStreak ?? base.stats.longestStreak,
          currentStreak: statsRaw.currentStreak ?? base.stats.currentStreak,
        }
      : null

  return {
    ...base,
    incomplete: base.incomplete || result.incomplete,
    prs,
    orgContributions,
    profileViews: profileViews.views,
    contributions,
  }
}
