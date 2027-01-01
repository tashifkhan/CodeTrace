import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { ArrowLeft, Share2, Check, LogIn, UserCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/hooks/useAuth'
import { shareUrl as currentShareUrl } from '@/lib/shareUrl'
import { cn } from '@/lib/utils'

interface Props {
  /** Where the back action points. Defaults to the dashboard. */
  backTo?: string
  /** Label for the back action. */
  backLabel?: string
  /** URL to share; defaults to the current page without anything private. */
  shareUrl?: string
  /** Title passed to the native share sheet. */
  shareTitle?: string
  className?: string
}

/** Shared terminal-titlebar header used across the app: traffic lights, the
 *  pixel CodeTrace wordmark, a back link and a share button (native share sheet
 *  where available, clipboard copy otherwise). */
export function AppHeader({
  backTo = '/app',
  backLabel = 'dashboard',
  shareUrl,
  shareTitle = 'CodeTrace',
  className,
}: Props) {
  const [copied, setCopied] = useState(false)
  const { user, loadFailed } = useAuth()

  const handleShare = async () => {
    const url = shareUrl ?? currentShareUrl()

    const copy = async () => {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }

    try {
      if (navigator.share) {
        await navigator.share({ title: shareTitle, url })
        return
      }
      await copy()
    } catch (err) {
      // Cancelling the native share sheet throws AbortError — not a failure.
      if (err instanceof Error && err.name === 'AbortError') return
      try { await copy() } catch { /* clipboard blocked — nothing more to do */ }
    }
  }

  return (
    <header className={cn('mb-8', className)}>
      <div className="term-window">
        <div className="term-bar">
          <span className="term-dot" style={{ background: 'var(--term-red)' }} />
          <span className="term-dot" style={{ background: 'var(--term-amber)' }} />
          <span className="term-dot" style={{ background: 'var(--term-green)' }} />
          <Link
            to="/"
            className="glow-text ml-2 font-pixel text-base text-foreground transition-opacity hover:opacity-80"
          >
            CodeTrace
          </Link>
          <div className="ml-auto flex items-center gap-1.5">
            <Button
              variant="ghost"
              size="sm"
              asChild
              className="font-mono text-xs text-muted-foreground hover:text-primary"
            >
              <Link to={backTo}>
                <ArrowLeft data-icon="inline-start" />
                <span className="sr-only sm:not-sr-only">{backLabel}</span>
              </Link>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleShare}
              className="font-mono text-xs text-muted-foreground hover:text-primary"
            >
              {copied ? <Check data-icon="inline-start" /> : <Share2 data-icon="inline-start" />}
              <span className="sr-only sm:not-sr-only" aria-live="polite">{copied ? 'copied' : 'share'}</span>
            </Button>
            {/* Auth entry point: account (userid + platform ids) when signed in, login
                when signed out, nothing when that is unknown */}
            {loadFailed ? null : user ? (
              <Button
                variant="ghost"
                size="sm"
                asChild
                className="font-mono text-xs text-muted-foreground hover:text-primary"
              >
                <Link to="/account">
                  <UserCircle2 data-icon="inline-start" />
                  <span className="sr-only sm:not-sr-only">account</span>
                </Link>
              </Button>
            ) : (
              <Button
                variant="ghost"
                size="sm"
                asChild
                className="font-mono text-xs text-muted-foreground hover:text-primary"
              >
                <Link to="/login">
                  <LogIn data-icon="inline-start" />
                  <span className="sr-only sm:not-sr-only">login</span>
                </Link>
              </Button>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}
