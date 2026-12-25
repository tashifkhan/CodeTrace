import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { Button } from '@/components/ui/button'
import {
  AUTH_STORAGE_KEY, getSupabase, isSupabaseConfigured, mayHaveSession, SupabaseLoadError,
} from '@/lib/supabase'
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

export function AuthProvider({ children }: { children: ReactNode }) {
  // Signed-out visitors never download supabase-js.
  const [needsClient, setNeedsClient] = useState(mayHaveSession)
  const neededAtStart = useRef(needsClient)
  const [session, setSession] = useState<Session | null>(null)
  const [isLoading, setIsLoading] = useState(needsClient)
  const [loadFailed, setLoadFailed] = useState(false)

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
      .then((client) => {
        allowReloadAgain()
        if (!mounted) return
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
        setLoadFailed(true)
        setIsLoading(false)
      })

    return () => {
      mounted = false
      unsubscribe?.()
    }
  }, [needsClient])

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
      {loadFailed && (
        <div
          role="alert"
          className="fixed inset-x-4 top-4 z-50 mx-auto flex max-w-md items-center justify-between gap-4 rounded-lg border border-border bg-popover px-4 py-3 shadow-xl shadow-black/50"
        >
          <p className="text-sm text-foreground">Sign-in didn't load. Reload the page to try again.</p>
          {/* A full reload, because some browsers never refetch a script that failed once. */}
          <Button size="sm" onClick={() => window.location.reload()} className="font-mono text-xs">
            Reload
          </Button>
        </div>
      )}
    </AuthContext.Provider>
  )
}
