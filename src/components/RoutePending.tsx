import { AppHeader } from './AppHeader'
import { DetailSkeleton } from './DetailSkeleton'

/** Shown while a page's code loads. Holds the viewport so nothing jumps. */
export function RoutePending() {
  return <div className="min-h-screen" aria-busy="true" />
}

/** Same frame the platform pages render while their data loads, so the switch
 *  from "loading code" to "loading data" is invisible. */
export function DetailPending() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8" aria-busy="true">
      <AppHeader />
      <div className="mt-6"><DetailSkeleton /></div>
    </div>
  )
}
