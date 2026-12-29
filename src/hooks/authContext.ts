import { createContext } from 'react'
import type { Session, User } from '@supabase/supabase-js'

export interface AuthContextValue {
  session: Session | null
  user: User | null
  isLoading: boolean
  /** The auth code didn't load, so whether anyone is signed in is unknown. */
  loadFailed: boolean
  isConfigured: boolean
}

export const AuthContext = createContext<AuthContextValue | null>(null)
