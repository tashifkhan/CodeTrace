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

/** The supabase-js file itself failed to download. */
export class SupabaseLoadError extends Error {
  constructor(cause: unknown) {
    super("Sign-in didn't load. Reload the page and try again.", { cause })
    this.name = 'SupabaseLoadError'
  }
}

let clientPromise: Promise<SupabaseClient<Database>> | null = null

/** Load supabase-js on first use and share one client. */
export function getSupabase(): Promise<SupabaseClient<Database>> {
  if (!isSupabaseConfigured) {
    return Promise.reject(
      new Error('Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'),
    )
  }
  clientPromise ??= import('@supabase/supabase-js')
    .catch((error) => { throw new SupabaseLoadError(error) })
    .then(({ createClient }) =>
      createClient<Database>(supabaseUrl!, supabaseAnonKey!, { auth: { storageKey: AUTH_STORAGE_KEY } }),
    )
    .catch((error) => {
      // Never keep a rejected promise. Browsers may still refuse to refetch a
      // failed script until the page reloads, so callers offer a reload.
      clientPromise = null
      throw error
    })
  return clientPromise
}

/** True on the redirect back from the sign-in provider, until supabase-js has
 *  read the tokens and cleaned the URL. */
export function hasAuthCallback() {
  return isSupabaseConfigured && /[#?&](access_token|code)=/.test(window.location.href)
}

/** False when the visitor is certainly signed out: nothing stored, and this is
 *  not the redirect back from the sign-in provider. */
export function mayHaveSession() {
  if (!isSupabaseConfigured) return false
  if (hasAuthCallback()) return true
  try {
    return window.localStorage.getItem(AUTH_STORAGE_KEY) !== null
  } catch {
    return false
  }
}
