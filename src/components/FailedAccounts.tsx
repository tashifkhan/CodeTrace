import { useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import type { ProfileCard } from '@/hooks/useCards'
import { PLATFORM_LABEL } from './platformMeta'

/** Lists the accounts a unified profile couldn't load, with a retry. */
export function FailedAccounts({ cards }: { cards: ProfileCard[] }) {
  const queryClient = useQueryClient()
  const failed = cards.filter((c) => c.isError && !c.card)
  if (failed.length === 0) return null

  const retry = () => failed.forEach((c) => {
    void queryClient.refetchQueries({ queryKey: ['card', c.platform, c.username] })
  })

  return (
    <div role="alert" className="tile mt-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-4 px-5 py-4">
      <div className="min-w-0">
        <p className="text-sm font-medium text-foreground">
          {failed.length === cards.length
            ? 'None of these accounts loaded'
            : "Some accounts didn't load, so totals leave them out"}
        </p>
        <ul className="mt-1.5 space-y-1 text-xs text-muted-foreground">
          {failed.map((c) => (
            <li key={`${c.platform}-${c.username}`} className="[overflow-wrap:anywhere]">
              <span className="text-foreground">{PLATFORM_LABEL[c.platform]}</span> @{c.username}: {c.error?.message ?? 'no response'}
            </li>
          ))}
        </ul>
      </div>
      <Button size="sm" variant="outline" onClick={retry} className="font-mono text-xs">Try again</Button>
    </div>
  )
}
