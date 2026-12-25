import type { Platform } from '@/types/api'

/** Brand accent color (CSS var) per platform. */
export const PLATFORM_ACCENT: Record<Platform, string> = {
  github: 'var(--platform-github)',
  leetcode: 'var(--platform-leetcode)',
  codeforces: 'var(--platform-codeforces)',
  gfg: 'var(--platform-gfg)',
  codechef: 'var(--platform-codechef)',
  hackerrank: 'var(--platform-hackerrank)',
  tuf: 'var(--platform-tuf)',
}

/** Human-readable platform label. */
export const PLATFORM_LABEL: Record<Platform, string> = {
  github: 'GitHub',
  leetcode: 'LeetCode',
  codeforces: 'Codeforces',
  gfg: 'GeeksForGeeks',
  codechef: 'CodeChef',
  hackerrank: 'HackerRank',
  tuf: 'takeUforward',
}

/** The user's page on the platform itself. */
export const PLATFORM_PROFILE_URL: Record<Platform, (username: string) => string> = {
  github: (u) => `https://github.com/${u}`,
  leetcode: (u) => `https://leetcode.com/u/${u}`,
  codeforces: (u) => `https://codeforces.com/profile/${u}`,
  gfg: (u) => `https://auth.geeksforgeeks.org/user/${u}`,
  codechef: (u) => `https://www.codechef.com/users/${u}`,
  hackerrank: (u) => `https://www.hackerrank.com/profile/${u}`,
  tuf: (u) => `https://takeuforward.org/profile/${u}`,
}

/** Codeforces title colors, lightened where the originals were too dark to read
 *  on this background. */
const CODEFORCES_RANK_COLORS: Record<string, string> = {
  'legendary grandmaster': '#ff4d4d',
  'international grandmaster': '#ff5c33',
  'grandmaster': '#ff6a26',
  'international master': '#ff8800',
  'master': '#ffaa00',
  'candidate master': '#e066e0',
  'expert': '#8080ff',
  'specialist': '#03a89e',
  'pupil': '#77ff77',
  'newbie': '#9a9a9a',
}

export function codeforcesRankColor(rank: string | null | undefined) {
  return CODEFORCES_RANK_COLORS[rank?.toLowerCase() ?? ''] ?? 'var(--color-muted-foreground)'
}
