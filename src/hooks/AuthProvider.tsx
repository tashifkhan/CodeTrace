import { useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { AUTH_STORAGE_KEY, getSupabase, isSupabaseConfigured, mayHaveSession } from '@/lib/supabase'
import { AuthContext, type AuthContextValue } from '@/hooks/authContext'

export function AuthProvider({ children }: { children: ReactNode }) {
  // Signed-out visitors never download supabase-js.
  const [needsClient, setNeedsClient] = useState(mayHaveSession)
  const [session, setSession] = useState<Session | null>(null)
  const [isLoading, setIsLoading] = useState(needsClient)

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
        if (!mounted) return
        // Fires once with the stored session, then again on every change.
        const { data } = client.auth.onAuthStateChange((_event, nextSession) => {
          setSession(nextSession)
          setIsLoading(false)
        })
        unsubscribe = () => data.subscription.unsubscribe()
      })
      .catch(() => {
        if (mounted) setIsLoading(false)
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
    isConfigured: isSupabaseConfigured,
  }), [session, isLoading])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
