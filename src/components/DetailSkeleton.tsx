import { Skeleton } from '@/components/ui/skeleton'

/** Detail-page skeleton: the hero, a stat band and a few numbered sections at
 *  the sizes the loaded page uses. */
export function DetailSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Loading stats</span>
      <div className="flex flex-col gap-7 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-center gap-4">
          <Skeleton className="size-16 rounded-2xl" />
          <div className="flex flex-col gap-2">
            <Skeleton className="h-5 w-24 rounded-full" />
            <Skeleton className="h-9 w-48 md:h-11" />
            <Skeleton className="h-4 w-32" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-x-6 sm:flex sm:gap-12">
          {[0, 1].map((i) => (
            <div key={i} className="flex flex-col gap-2">
              <Skeleton className="h-9 w-24" />
              <Skeleton className="h-3 w-20" />
            </div>
          ))}
        </div>
      </div>
      <div className="mt-6 h-px w-full bg-border" />

      <div className="mt-9 flex flex-col gap-12">
        {[0, 1, 2].map((i) => (
          <div key={i}>
            <div className="mb-5 flex items-center gap-3">
              <Skeleton className="h-3 w-5" />
              <Skeleton className="h-4 w-32" />
              <span className="h-px flex-1 bg-border" />
            </div>
            <div className="grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-4">
              {[0, 1, 2, 3].map((j) => (
                <div key={j} className="flex flex-col gap-2">
                  <Skeleton className="h-8 w-16" />
                  <Skeleton className="h-3 w-20" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
