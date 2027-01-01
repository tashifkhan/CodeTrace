import { EMPTY_USERNAMES } from '@/lib/profileConfig'

// The address bar can hold sign-in tokens, so nothing shares or stores it as is.
// These build a URL from the route and the parameters listed here. The fragment
// is never included.
const ACCOUNT_PARAMS = Object.keys(EMPTY_USERNAMES)

type Params = Iterable<[string, string]>

function pathWith(path: string, params: Params, allowed: string[]) {
  const query = new URLSearchParams([...params].filter(([key, value]) => allowed.includes(key) && value)).toString()
  // Commas separate stacked accounts and are easier to read unescaped.
  return query ? `${path}?${query.replaceAll('%2C', ',')}` : path
}

const currentParams = () => new URLSearchParams(window.location.search)

/** The current route with only its account parameters, for coming back later. */
export function currentPath() {
  return pathWith(window.location.pathname, currentParams(), ACCOUNT_PARAMS)
}

/** A link that is safe to share or copy. Defaults to the current page. */
export function shareUrl(path = window.location.pathname, params: Params = currentParams()) {
  return window.location.origin + pathWith(path, params, ACCOUNT_PARAMS)
}

/** Where Google should send someone back to when they sign in from this page. */
export function signInReturnUrl() {
  const { origin, pathname } = window.location
  if (pathname === '/login') {
    const next = currentParams().get('next')
    return origin + (next?.startsWith('/') ? next : '/account')
  }
  return origin + pathWith(pathname, currentParams(), [...ACCOUNT_PARAMS, 'next'])
}
