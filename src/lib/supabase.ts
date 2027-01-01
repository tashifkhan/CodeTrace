import type { AuthError, SupabaseClient } from '@supabase/supabase-js'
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
      createClient<Database>(supabaseUrl!, supabaseAnonKey!, {
        // The callback is read below. supabase-js would leave its tokens in the
        // browser history, one press of Back away.
        auth: { storageKey: AUTH_STORAGE_KEY, detectSessionInUrl: false },
      }),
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
  forgetPendingSignIn()
  const { error } = await client.auth.signInWithOAuth({ provider: 'google', options: { redirectTo } })
  if (error) throw error
}

const ERROR_PARAMS = ['error', 'error_code', 'error_description']
const CALLBACK_PARAMS = [
  'access_token', 'refresh_token', 'provider_token', 'provider_refresh_token',
  'expires_at', 'expires_in', 'token_type', 'code', ...ERROR_PARAMS,
]

interface SignInTokens {
  access_token: string
  refresh_token: string
}

/** Read what the sign-in redirect added to the URL and take it out. This runs
 *  while the app's modules load, before the router and analytics see the URL,
 *  and replaces the history entry, so Back can't bring the tokens up again. */
function takeAuthCallback() {
  const url = new URL(window.location.href)
  const fragment = new URLSearchParams(url.hash.slice(1))
  const get = (name: string) => fragment.get(name) ?? url.searchParams.get(name)
  if (!isSupabaseConfigured || !CALLBACK_PARAMS.some((name) => get(name) !== null)) {
    return { tokens: null, failed: false }
  }
  const access_token = get('access_token')
  const refresh_token = get('refresh_token')
  // The provider's description of an error isn't kept, because anyone can write
  // one into a link.
  const failed = ERROR_PARAMS.some((name) => get(name) !== null)
  CALLBACK_PARAMS.forEach((name) => url.searchParams.delete(name))
  window.history.replaceState(window.history.state, '', url.pathname + url.search)
  const tokens: SignInTokens | null =
    !failed && access_token && refresh_token ? { access_token, refresh_token } : null
  return { tokens, failed }
}

// Tokens of a sign-in that isn't finished, kept so that a reload can try again.
const PENDING_KEY = 'codetrace_auth_pending'

/** Only a reload continues a sign-in. On any other visit, someone else may have
 *  used the browser since, and must not be signed in as the earlier person. */
function tokensToRetry(): SignInTokens | null {
  const [navigation] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
  if (navigation?.type !== 'reload') return null
  try {
    const value = JSON.parse(window.sessionStorage.getItem(PENDING_KEY) ?? 'null')
    return typeof value?.access_token === 'string' && typeof value?.refresh_token === 'string' ? value : null
  } catch {
    return null
  }
}

const callback = takeAuthCallback()
let pendingSignIn = callback.tokens ?? (callback.failed ? null : tokensToRetry())
if (callback.tokens) {
  try {
    window.sessionStorage.setItem(PENDING_KEY, JSON.stringify(callback.tokens))
  } catch {
    // Storage blocked. Signing in still works, only a reload can't retry it.
  }
} else if (!pendingSignIn) {
  forgetPendingSignIn()
}

// Another tab signed in or out. That is newer than a sign-in still waiting here.
window.addEventListener('storage', (event) => {
  if (event.key === AUTH_STORAGE_KEY || event.key === null) forgetPendingSignIn()
})

/** The provider sent the visitor back with an error, such as a cancelled sign-in. */
export const providerReturnedError = callback.failed

export function forgetPendingSignIn() {
  pendingSignIn = null
  try {
    window.sessionStorage.removeItem(PENDING_KEY)
  } catch {
    // Storage blocked. Nothing was stored.
  }
}

/** True when trying the same tokens again can't help. Network trouble, rate
 *  limits and server errors may pass. */
function isRejected(error: AuthError) {
  if (error.name === 'AuthRetryableFetchError' || error.name === 'AuthUnknownError') return false
  return error.status !== 429 && !(error.status && error.status >= 500)
}

type SignInResult = 'ok' | 'rejected' | 'unknown'
let finishing: Promise<SignInResult> | null = null

/** Sign in with the tokens from the redirect, if there are any. Calls made
 *  while one is running share it. */
export function finishSignIn(client: SupabaseClient<Database>): Promise<SignInResult> {
  finishing ??= exchangeTokens(client).finally(() => { finishing = null })
  return finishing
}

async function exchangeTokens(client: SupabaseClient<Database>): Promise<SignInResult> {
  if (!pendingSignIn) return 'ok'
  const { error } = await client.auth.setSession(pendingSignIn)
  if (error && !isRejected(error)) return 'unknown'
  forgetPendingSignIn()
  return error ? 'rejected' : 'ok'
}

/** False when the visitor is certainly signed out: nothing stored, and no
 *  sign-in waiting to be finished. */
export function mayHaveSession() {
  if (!isSupabaseConfigured) return false
  if (pendingSignIn) return true
  try {
    return window.localStorage.getItem(AUTH_STORAGE_KEY) !== null
  } catch {
    return false
  }
}
