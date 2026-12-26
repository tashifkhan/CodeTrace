// Checks for the fields the pages read, run before a reply is cached. Shapes
// follow CANONICAL_SCHEMA.md. Lists and objects must be there with the right
// type. Single values may be null or absent, and unknown fields are ignored.

import type { Platform } from '../types/api'
import type { CardEndpoint } from './cards'

export type Check = (value: unknown) => boolean

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

const num: Check = (v) => typeof v === 'number' && Number.isFinite(v)
const str: Check = (v) => typeof v === 'string'
const strOrNum: Check = (v) => str(v) || num(v)
const day: Check = (v) => typeof v === 'string' && /^\d{4}-\d{1,2}-\d{1,2}/.test(v)
const optional = (check: Check): Check => (v) => v == null || check(v)
const listOf = (check: Check): Check => (v) => Array.isArray(v) && v.every(check)
const recordOf = (check: Check): Check => (v) => isRecord(v) && Object.values(v).every(check)
const shape = (fields: Record<string, Check>): Check => (v) =>
  isRecord(v) && Object.entries(fields).every(([key, check]) => check(v[key]))

const maybeNum = optional(num)
const maybeStr = optional(str)

// ── Unified `data` blocks ────────────────────────────────────────────────────

const badge = shape({
  id: optional(strOrNum), name: maybeStr, icon: maybeStr, level: optional(strOrNum),
})

const SECTIONS: Record<CardEndpoint, Check> = {
  profile: shape({
    displayName: maybeStr, username: maybeStr, avatar: maybeStr, country: maybeStr,
    countryFlag: maybeStr, institution: maybeStr, company: maybeStr, bio: maybeStr,
    websites: listOf(str),
    social: shape({ github: maybeStr, twitter: maybeStr, linkedin: maybeStr }),
  }),
  stats: shape({
    totalSolved: maybeNum, totalQuestions: maybeNum, acceptanceRate: maybeNum,
    byDifficulty: recordOf(maybeNum),
    topicAnalysis: listOf(shape({ topic: str, count: num })),
  }),
  contests: shape({
    count: maybeNum, rating: maybeNum, maxRating: maybeNum, rank: optional(strOrNum),
    globalRanking: maybeNum, topPercentage: maybeNum,
    history: listOf(shape({
      name: maybeStr, timestamp: maybeNum, rating: maybeNum, ranking: maybeNum,
      problemsSolved: maybeNum, totalProblems: maybeNum,
    })),
  }),
  rating: shape({
    current: maybeNum, max: maybeNum,
    history: listOf(shape({ timestamp: maybeNum, rating: maybeNum, contestName: maybeStr })),
  }),
  heatmap: shape({
    totalSubmissions: maybeNum, totalActiveDays: maybeNum, currentStreak: maybeNum,
    longestStreak: maybeNum, maxDailySubmissions: maybeNum,
    firstActiveDate: optional(day), lastActiveDate: optional(day),
    dailyContributions: listOf(shape({ date: day, count: num })),
    // Older backends leave these two out, and the pages work without them.
    yearlyContributions: optional(listOf(shape({ year: num, totalSubmissions: num, activeDays: num }))),
    availableYears: optional(listOf(num)),
  }),
  badges: shape({ count: maybeNum, active: optional(badge), list: listOf(badge) }),
}

// ── Older top-level fields the LeetCode and HackerRank pages still read ──────

const legacyBadge = shape({
  id: optional(strOrNum), displayName: maybeStr, name: maybeStr, icon: maybeStr, creationDate: optional(strOrNum),
})
const submitRows = listOf(shape({ difficulty: str, count: num, submissions: num, rank: maybeNum }))

const PRACTICE_FIELDS: Partial<Record<CardEndpoint, Check>> = {
  profile: shape({
    githubUrl: maybeStr, twitterUrl: maybeStr, linkedinUrl: maybeStr,
    contributions: optional(shape({ points: maybeNum, questionCount: maybeNum, testcaseCount: maybeNum })),
    profile: optional(shape({
      realName: maybeStr, userAvatar: maybeStr, birthday: maybeStr, countryName: maybeStr,
      company: maybeStr, school: maybeStr, aboutMe: maybeStr, starRating: maybeNum,
      websites: listOf(str), skillTags: optional(listOf(str)),
    })),
    activeBadge: optional(legacyBadge),
    submitStats: optional(shape({ acSubmissionNum: submitRows, totalSubmissionNum: submitRows })),
    recentSubmissions: optional(listOf(shape({
      title: str, titleSlug: maybeStr, timestamp: optional(strOrNum), statusDisplay: maybeStr, lang: maybeStr,
    }))),
  }),
  stats: shape({
    totalSolved: maybeNum, totalQuestions: maybeNum, acceptanceRate: maybeNum, ranking: maybeNum,
    easySolved: maybeNum, mediumSolved: maybeNum, hardSolved: maybeNum,
    totalEasy: maybeNum, totalMedium: maybeNum, totalHard: maybeNum,
    practiceScore: maybeNum, contributionPoints: maybeNum, reputation: maybeNum,
    submissionCalendar: optional(recordOf(strOrNum)),
  }),
  contests: shape({
    attendedContestsCount: maybeNum, rating: maybeNum, globalRanking: maybeNum,
    totalParticipants: maybeNum, topPercentage: maybeNum,
    badge: optional(shape({ name: maybeStr })),
    contestHistory: optional(listOf(shape({
      rating: num, ranking: num, problemsSolved: maybeNum, totalProblems: maybeNum,
      contest: shape({ title: str, startTime: maybeNum }),
    }))),
  }),
  badges: shape({
    badges: optional(listOf(legacyBadge)), upcomingBadges: optional(listOf(legacyBadge)), activeBadge: optional(legacyBadge),
  }),
}

/** The check for one unified endpoint, including any older fields its page reads. */
export function unifiedCheck(platform: Platform, endpoint: CardEndpoint): Check {
  const older = platform === 'leetcode' || platform === 'hackerrank' ? PRACTICE_FIELDS[endpoint] : undefined
  return (payload) =>
    isRecord(payload) && SECTIONS[endpoint](payload.data) && (!older || older(payload))
}

// ── GitHub endpoints with no `data` envelope ─────────────────────────────────

const calendarYear = shape({
  data: optional(shape({ user: optional(shape({ contributionsCollection: optional(shape({
    contributionCalendar: optional(shape({
      weeks: optional(listOf(shape({
        contributionDays: listOf(shape({ date: day, contributionCount: num })),
      }))),
    })),
  })) })) })),
})

export const isPinned = listOf(shape({
  name: str, url: maybeStr, description: maybeStr, stars: num, forks: num, primary_language: maybeStr,
}))
export const isPullRequests = listOf(shape({
  repo: str, number: num, title: str, state: str, url: maybeStr, created_at: str, merged_at: maybeStr,
}))
export const isOrgs = listOf(shape({
  org: str, org_url: maybeStr, org_avatar_url: maybeStr, repos: listOf(str),
}))
export const isStars = shape({
  total_stars: num,
  repositories: listOf(shape({ name: str, stars: num, language: maybeStr })),
})
export const isProfileViews = shape({ views: num })
export const isContributions = shape({
  contributions: recordOf(calendarYear),
  totalCommits: maybeNum, longestStreak: maybeNum, currentStreak: maybeNum,
})

// ── Codeforces ───────────────────────────────────────────────────────────────

export const isUpcomingContests = listOf(shape({
  id: num, name: str, startTimeSeconds: num, durationSeconds: maybeNum,
  type: maybeStr, websiteUrl: maybeStr, description: maybeStr, preparedBy: maybeStr,
}))
