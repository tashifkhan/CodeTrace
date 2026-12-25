// Titles, descriptions and structured data for the stats pages. The browser
// (SeoHead) and the link-preview function (api/card.js) both read this, so a
// shared link and the page it opens say the same thing.

export const SITE_URL = 'https://codetrace.xyz'
export const SITE_NAME = 'CodeTrace'
export const DEFAULT_IMAGE = `${SITE_URL}/og-image.png`

export const HOME_META = {
  title: 'CodeTrace: coding stats from 7 platforms on one page',
  description:
    'See GitHub, LeetCode, Codeforces, GeeksforGeeks, CodeChef, HackerRank and takeUforward stats on one page. Ratings, solved problems and activity, free, with a link to share.',
  url: `${SITE_URL}/`,
  type: 'website',
}

export const DASHBOARD_META = {
  title: 'Look up coding stats by username',
  description:
    'Enter usernames for GitHub, LeetCode, Codeforces, GeeksforGeeks, CodeChef, HackerRank or takeUforward and see ratings, solved problems and activity together.',
  url: `${SITE_URL}/app`,
  type: 'website',
}

const PLATFORMS = {
  github: { name: 'GitHub', covers: 'contributions, repositories, stars and languages', profile: (u) => `https://github.com/${u}` },
  leetcode: { name: 'LeetCode', covers: 'solved problems, contest rating and submission calendar', profile: (u) => `https://leetcode.com/u/${u}` },
  codeforces: { name: 'Codeforces', covers: 'rating history, rank and contests', profile: (u) => `https://codeforces.com/profile/${u}` },
  gfg: { name: 'GeeksforGeeks', covers: 'problems solved, coding score and activity', profile: (u) => `https://www.geeksforgeeks.org/user/${u}/` },
  codechef: { name: 'CodeChef', covers: 'rating history, stars and contests', profile: (u) => `https://www.codechef.com/users/${u}` },
  hackerrank: { name: 'HackerRank', covers: 'badges, solved problems and activity', profile: (u) => `https://www.hackerrank.com/profile/${u}` },
  tuf: { name: 'takeUforward', covers: 'DSA sheet progress and solved problems', profile: (u) => `https://takeuforward.org/profile/${u}` },
}

export function statsMeta(platform, username) {
  const { name, covers, profile } = PLATFORMS[platform]
  const slug = encodeURIComponent(username)
  const url = `${SITE_URL}/${platform}/${slug}`
  const title = `${username}'s ${name} stats`
  return {
    title,
    description: `${username} on ${name}: ${covers}. Live stats on ${SITE_NAME}.`,
    url,
    type: 'profile',
    jsonLd: profilePage({ name: username, url, sameAs: [profile(slug)] }),
  }
}

export function publicProfileMeta(username, displayName) {
  const slug = encodeURIComponent(username)
  const url = `${SITE_URL}/${slug}`
  const label = displayName && displayName !== username ? `${displayName} (@${username})` : `@${username}`
  return {
    title: `${label} coding profile`,
    description: `${label} on ${SITE_NAME}: coding stats from every platform they use, on one page.`,
    url,
    type: 'profile',
    jsonLd: profilePage({ name: displayName || username, alternateName: username, url }),
  }
}

function profilePage({ url, ...person }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    url,
    mainEntity: { '@type': 'Person', url, ...person },
  }
}

export function fullTitle(title) {
  return title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`
}

/** Metadata for a URL path, for callers that only have the path. */
export function metaForPath(pathname) {
  let parts
  try {
    parts = pathname.split('/').filter(Boolean).map(decodeURIComponent)
  } catch {
    return HOME_META
  }
  const [first, second] = parts
  if (parts.length === 1 && first === 'app') return DASHBOARD_META
  if (parts.length === 2 && Object.hasOwn(PLATFORMS, first)) return statsMeta(first, second)
  // Usernames are stored in lower case, and the app opens /Alice as alice.
  const handle = first?.toLowerCase()
  if (parts.length === 1 && !RESERVED.has(handle) && /^[a-z0-9][a-z0-9_-]{2,29}$/.test(handle)) return publicProfileMeta(handle)
  return HOME_META
}

// Paths the app uses, so nobody can claim them as a username.
export const RESERVED = new Set([
  'account', 'api', 'app', 'auth', 'codechef', 'codeforces', 'dashboard', 'docs',
  'gfg', 'github', 'hackerrank', 'leetcode', 'link', 'links', 'login', 'logout',
  'me', 'onboarding', 'profile', 's', 'settings', 'share', 'tuf', 'u', 'username',
])
