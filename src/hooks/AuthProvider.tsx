import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { Button } from '@/components/ui/button'
import {
  AUTH_STORAGE_KEY, clearAuthCallback, getSupabase, hasAuthCallback, isSupabaseConfigured, mayHaveSession,
  providerReturnedError, signInWithGoogle, SupabaseLoadError,
} from '@/lib/supabase'
import { signInReturnUrl } from '@/lib/shareUrl'
import { AuthContext, type AuthContextValue } from '@/hooks/authContext'

const RELOADED_KEY = 'codetrace_auth_reloaded'

/** Reload at most once until sign-in loads. A reload picks up new file names
 *  after a deploy and keeps the URL, including the sign-in callback. */
function reloadOnce() {
  try {
    if (window.sessionStorage.getItem(RELOADED_KEY)) return false
    window.sessionStorage.setItem(RELOADED_KEY, '1')
  } catch {
    return false // can't remember the reload, so don't risk a loop
  }
  window.location.reload()
  return true
}

function allowReloadAgain() {
  try {
    window.sessionStorage.removeItem(RELOADED_KEY)
  } catch {
    // Storage blocked. Nothing was stored.
  }
}

/** True when trying the same tokens again can't help. Network trouble, rate
 *  limits and server errors may pass, so those keep the callback. */
function isRejected(error: { name: string; status?: number }) {
  if (error.name === 'AuthRetryableFetchError' || error.name === 'AuthUnknownError') return false
  return error.status !== 429 && !(error.status && error.status >= 500)
}

export function AuthProvider({ children }: { children: ReactNode }) {
  // Signed-out visitors never download supabase-js.
  const [needsClient, setNeedsClient] = useState(mayHaveSession)
  const neededAtStart = useRef(needsClient)
  const [session, setSession] = useState<Session | null>(null)
  const [isLoading, setIsLoading] = useState(needsClient)
  // unknown: sign-in couldn't be checked, a reload may help.
  // rejected: this sign-in is over, only a new one helps.
  const [problem, setProblem] = useState<'unknown' | 'rejected' | null>(
    providerReturnedError ? 'rejected' : null,
  )
  const loadFailed = problem === 'unknown'

  // Signing in from another tab writes the session to localStorage.
  useEffect(() => {
    if (needsClient || !isSupabaseConfigured) return
    const onStorage = (event: StorageEvent) => {
      if (event.key === AUTH_STORAGE_KEY && event.newValue) setNeedsClient(true)
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [needsClient])

  useEffect(() => {
    if (!needsClient) return

    let mounted = true
    let unsubscribe: (() => void) | undefined

    getSupabase()
      .then(async (client) => {
        allowReloadAgain()
        // Resolves once the callback in the URL, if any, has been dealt with.
        const { error } = await client.auth.initialize()
        if (!mounted) return
        // A sign-in that worked has already taken its tokens out of the URL.
        if (hasAuthCallback()) {
          if (error && !isRejected(error)) {
            setProblem('unknown')
          } else {
            clearAuthCallback()
            if (error) setProblem('rejected')
          }
        }
        // Fires once with the stored session, then again on every change.
        const { data } = client.auth.onAuthStateChange((_event, nextSession) => {
          setSession(nextSession)
          setIsLoading(false)
        })
        unsubscribe = () => data.subscription.unsubscribe()
      })
      .catch((error) => {
        if (!mounted) return
        // Only reload by itself while the page is starting, never mid-visit.
        if (error instanceof SupabaseLoadError && neededAtStart.current && reloadOnce()) return
        setProblem('unknown')
        setIsLoading(false)
      })

    return () => {
      mounted = false
      unsubscribe?.()
    }
  }, [needsClient])

  const signInAgain = () => {
    signInWithGoogle(signInReturnUrl()).catch(() => setProblem('unknown'))
  }

  const value = useMemo<AuthContextValue>(() => ({
    session,
    user: session?.user ?? null,
    isLoading,
    loadFailed,
    isConfigured: isSupabaseConfigured,
  }), [session, isLoading, loadFailed])

  return (
    <AuthContext.Provider value={value}>
      {children}
      {problem && (
        <div
          role="alert"
          className="fixed inset-x-4 top-4 z-50 mx-auto flex max-w-md items-center justify-between gap-4 rounded-lg border border-border bg-popover px-4 py-3 shadow-xl shadow-black/50"
        >
          <p className="text-sm text-foreground">
            {loadFailed ? "Sign-in didn't load. Reload the page to try again." : "Sign-in didn't work."}
          </p>
          {loadFailed ? (
            // A full reload, because some browsers never refetch a script that failed once.
            <Button size="sm" onClick={() => window.location.reload()} className="font-mono text-xs">
              Reload
            </Button>
          ) : (
            <div className="flex shrink-0 gap-2">
              <Button size="sm" variant="ghost" onClick={() => setProblem(null)} className="font-mono text-xs">
                Dismiss
              </Button>
              <Button size="sm" onClick={signInAgain} className="font-mono text-xs">
                Try again
              </Button>
            </div>
          )}
        </div>
      )}
    </AuthContext.Provider>
  )
}
