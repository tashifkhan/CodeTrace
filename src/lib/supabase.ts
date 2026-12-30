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

export async function signInWithGoogle(redirectTo: string) {
  const client = await getSupabase()
  const { error } = await client.auth.signInWithOAuth({ provider: 'google', options: { redirectTo } })
  if (error) throw error
}

const ERROR_PARAMS = ['error', 'error_code', 'error_description']
const CALLBACK_PARAMS = [
  'access_token', 'refresh_token', 'provider_token', 'provider_refresh_token',
  'expires_at', 'expires_in', 'token_type', 'code', ...ERROR_PARAMS,
]

function urlHas(names: string[]) {
  if (!isSupabaseConfigured) return false
  const { search, hash } = window.location
  const query = new URLSearchParams(search)
  const fragment = new URLSearchParams(hash.slice(1))
  return names.some((name) => query.has(name) || fragment.has(name))
}

/** True on the redirect back from the sign-in provider, until the tokens have
 *  been read and taken out of the URL. */
export function hasAuthCallback() {
  return urlHas(['access_token', 'refresh_token', 'code'])
}

/** Take everything the sign-in redirect added out of the URL. */
export function clearAuthCallback() {
  const url = new URL(window.location.href)
  CALLBACK_PARAMS.forEach((name) => url.searchParams.delete(name))
  window.history.replaceState(window.history.state, '', url.pathname + url.search)
}

/** The provider sent the visitor back with an error, such as a cancelled
 *  sign-in. Read once, before the router starts, then removed from the URL. Its
 *  description isn't shown, because anyone can write one into a link. */
export const providerReturnedError = urlHas(ERROR_PARAMS)
if (providerReturnedError) clearAuthCallback()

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
