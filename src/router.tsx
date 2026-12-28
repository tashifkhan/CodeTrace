import { createRouter, createRoute, createRootRoute, lazyRouteComponent, Outlet } from '@tanstack/react-router'
import { NuqsAdapter } from 'nuqs/adapters/tanstack-router'
import { DetailPending, RoutePending } from '@/components/RoutePending'

// Each page is its own chunk. lazyRouteComponent also reloads once when a chunk
// is gone because a new version was deployed while the tab was open.
const HomePage = lazyRouteComponent(() => import('@/pages/HomePage'), 'HomePage')
const GitHubPage = lazyRouteComponent(() => import('@/pages/GitHubPage'), 'GitHubPage')
const LeetCodePage = lazyRouteComponent(() => import('@/pages/LeetCodePage'), 'LeetCodePage')
const CodeforcesPage = lazyRouteComponent(() => import('@/pages/CodeforcesPage'), 'CodeforcesPage')
const GFGPage = lazyRouteComponent(() => import('@/pages/GFGPage'), 'GFGPage')
const CodeChefPage = lazyRouteComponent(() => import('@/pages/CodeChefPage'), 'CodeChefPage')
const HackerRankPage = lazyRouteComponent(() => import('@/pages/HackerRankPage'), 'HackerRankPage')
const TUFPage = lazyRouteComponent(() => import('@/pages/TUFPage'), 'TUFPage')
const ProfilePage = lazyRouteComponent(() => import('@/pages/ProfilePage'), 'ProfilePage')
const MarketPage = lazyRouteComponent(() => import('@/pages/MarketPage'), 'MarketPage')
const LoginPage = lazyRouteComponent(() => import('@/pages/LoginPage'), 'LoginPage')
const AccountPage = lazyRouteComponent(() => import('@/pages/AccountPage'), 'AccountPage')
const PublicProfilePage = lazyRouteComponent(() => import('@/pages/PublicProfilePage'), 'PublicProfilePage')
const NotFoundPage = lazyRouteComponent(() => import('@/pages/NotFoundPage'), 'NotFoundPage')

const rootRoute = createRootRoute({
  component: () => (
    <NuqsAdapter>
      <Outlet />
    </NuqsAdapter>
  ),
})

export const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: MarketPage,
})

export const appRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/app',
  component: HomePage,
})

export const githubRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/github/$username',
  component: GitHubPage,
  pendingComponent: DetailPending,
})

export const leetcodeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/leetcode/$username',
  component: LeetCodePage,
  pendingComponent: DetailPending,
})

export const codeforcesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/codeforces/$username',
  component: CodeforcesPage,
  pendingComponent: DetailPending,
})

export const gfgRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/gfg/$username',
  component: GFGPage,
  pendingComponent: DetailPending,
})

export const codechefRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/codechef/$username',
  component: CodeChefPage,
  pendingComponent: DetailPending,
})

export const hackerrankRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/hackerrank/$username',
  component: HackerRankPage,
  pendingComponent: DetailPending,
})

export const tufRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/tuf/$username',
  component: TUFPage,
  pendingComponent: DetailPending,
})

export const profileRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/profile',
  component: ProfilePage,
})

export const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/login',
  component: LoginPage,
  // Where to continue after a successful sign-in (e.g. /links).
  validateSearch: (search: Record<string, unknown>): { next?: string } => {
    const next = typeof search.next === 'string' && search.next.startsWith('/') ? search.next : undefined
    return next ? { next } : {}
  },
})

// Where to return after claiming a userid (e.g. the dashboard results the
// visitor was about to save — including its ?handles query string).
const accountSearch = (search: Record<string, unknown>): { next?: string } => {
  const next = typeof search.next === 'string' && search.next.startsWith('/') ? search.next : undefined
  return next ? { next } : {}
}

export const accountRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/account',
  component: AccountPage,
  validateSearch: accountSearch,
})

// Legacy alias — the old onboarding URL now serves the full account page.
export const onboardingRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/onboarding',
  component: AccountPage,
  validateSearch: accountSearch,
})

export const publicProfileRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/$profileUsername',
  component: PublicProfilePage,
})

const routeTree = rootRoute.addChildren([
  indexRoute,
  appRoute,
  loginRoute,
  accountRoute,
  onboardingRoute,
  githubRoute,
  leetcodeRoute,
  codeforcesRoute,
  gfgRoute,
  codechefRoute,
  hackerrankRoute,
  tufRoute,
  profileRoute,
  publicProfileRoute,
])

export const router = createRouter({
  routeTree,
  defaultNotFoundComponent: NotFoundPage,
  defaultPendingComponent: RoutePending,
  // Keep the current page up briefly before showing the pending frame, and drop
  // the frame as soon as the code arrives.
  defaultPendingMs: 150,
  defaultPendingMinMs: 0,
  // Fetch a page's code on hover, focus or touch.
  defaultPreload: 'intent',
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
