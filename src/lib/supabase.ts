import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/supabase'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey)

// Same value supabase-js picks by default, so existing sessions keep working.
// Set here because mayHaveSession() reads it before the library loads.
export const AUTH_STORAGE_KEY = isSupabaseConfigured
  ? `sb-${new URL(supabaseUrl!).hostname.split('.')[0]}-auth-token`
  : ''

let clientPromise: Promise<SupabaseClient<Database>> | null = null

/** Load supabase-js on first use and share one client. */
export function getSupabase(): Promise<SupabaseClient<Database>> {
  if (!isSupabaseConfigured) {
    return Promise.reject(
      new Error('Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'),
    )
  }
  clientPromise ??= import('@supabase/supabase-js')
    .then(({ createClient }) =>
      createClient<Database>(supabaseUrl!, supabaseAnonKey!, { auth: { storageKey: AUTH_STORAGE_KEY } }),
    )
    .catch((error) => {
      clientPromise = null
      throw error
    })
  return clientPromise
}

/** False when the visitor is certainly signed out: nothing stored, and this is
 *  not the redirect back from the sign-in provider. */
export function mayHaveSession() {
  if (!isSupabaseConfigured) return false
  if (/[#?&](access_token|code)=/.test(window.location.href)) return true
  try {
    return window.localStorage.getItem(AUTH_STORAGE_KEY) !== null
  } catch {
    return false
  }
}
