import { QueryClient } from '@tanstack/react-query'

const MINUTE = 60 * 1000

/** Stats backends scrape and cache upstream sites, so figures move slowly. */
export const STATS_STALE_TIME = 45 * MINUTE

export class HttpError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'HttpError'
    this.status = status
  }
}

/** One retry for network failures and 5xx. A 404 or 429 won't change on retry. */
function shouldRetry(failureCount: number, error: Error) {
  if (error instanceof HttpError && error.status >= 400 && error.status < 500) return false
  return failureCount < 1
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: shouldRetry,
      staleTime: STATS_STALE_TIME,
      // Must outlast staleTime, or fresh data is dropped 5 minutes after a page unmounts.
      gcTime: 60 * MINUTE,
      refetchOnWindowFocus: false,
    },
  },
})
