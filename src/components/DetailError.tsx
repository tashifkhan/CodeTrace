import { AlertTriangle, ExternalLink, RotateCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { Platform } from '@/types/api'
import { PLATFORM_LABEL, PLATFORM_PROFILE_URL } from './platformMeta'

interface Props {
  platform: Platform
  username: string
  error: Error | null
  onRetry: () => void
  retrying?: boolean
}

/** Full-page error for a platform detail page: what failed, why, and two ways on. */
export function DetailError({ platform, username, error, onRetry, retrying = false }: Props) {
  const label = PLATFORM_LABEL[platform]
  return (
    <div role="alert" className="tile mt-10 flex flex-col items-center px-6 py-14 text-center">
      <AlertTriangle className="size-6 text-destructive" aria-hidden />
      <h1 className="mt-4 font-heading text-xl font-semibold text-foreground [overflow-wrap:anywhere]">
        Couldn't load {username} from {label}
      </h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
        {error?.message ?? 'The stats API returned nothing for this account.'}
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Button size="sm" onClick={onRetry} disabled={retrying} className="font-mono text-xs">
          <RotateCw data-icon="inline-start" className={retrying ? 'animate-spin' : undefined} />
          {retrying ? 'Trying again' : 'Try again'}
        </Button>
        <Button size="sm" variant="outline" asChild className="font-mono text-xs">
          <a href={PLATFORM_PROFILE_URL[platform](encodeURIComponent(username))} target="_blank" rel="noreferrer">
            Open on {label}
            <ExternalLink data-icon="inline-end" />
          </a>
        </Button>
      </div>
    </div>
  )
}
