// Hook layer over the unified card service.
//
// Components never call `fetch`/services directly — they consume these hooks,
// which own the React Query keys, enable/disable logic, and aggregation.

import { useCallback, useMemo } from 'react'
import { useQuery, useQueries, type UseQueryResult } from '@tanstack/react-query'
import type { Platform } from '../types/api'
import type { UnifiedCard } from '../types/unified'
import { fetchCard, ALL_PLATFORMS } from '../api/cards'
import { splitAccounts } from '../lib/utils'

/** Single platform unified card. */
export function useCard(platform: Platform, username: string | undefined) {
  return useQuery({
    queryKey: ['card', platform, username],
    queryFn: () => fetchCard(platform, username!),
    enabled: !!username,
  })
}

export interface ProfileCard {
  platform: Platform
  username: string
  card: UnifiedCard | undefined
  isLoading: boolean
  isError: boolean
  error: Error | null
}

/**
 * Fetch unified cards for every supplied account in parallel.
 * Accepts a partial `{ platform: usernames }` map where each value may hold
 * several comma-separated accounts; returns one entry per *account*, in
 * canonical platform order. Memoize `usernames`: a new object rebuilds every row.
 */
export function useProfileCards(usernames: Partial<Record<Platform, string>>) {
  const active = useMemo(
    () =>
      ALL_PLATFORMS.flatMap((p) =>
        splitAccounts(usernames[p]).map((username) => ({ platform: p, username })),
      ),
    [usernames],
  )

  // `combine` keeps the returned arrays identical between renders until a query
  // changes, so everything memoized on `cards` or `loaded` stays memoized.
  const combine = useCallback(
    (results: UseQueryResult<UnifiedCard, Error>[]) => {
      const cards: ProfileCard[] = active.map(({ platform, username }, i) => ({
        platform,
        username,
        card: results[i]?.data,
        isLoading: results[i]?.isLoading ?? false,
        isError: results[i]?.isError ?? false,
        error: results[i]?.error ?? null,
      }))
      return {
        cards,
        loaded: cards.flatMap((c) => (c.card ? [c.card] : [])),
        isLoading: cards.some((c) => c.isLoading),
        activeCount: active.length,
      }
    },
    [active],
  )

  return useQueries({
    queries: active.map(({ platform, username }) => ({
      queryKey: ['card', platform, username],
      queryFn: () => fetchCard(platform, username),
    })),
    combine,
  })
}
