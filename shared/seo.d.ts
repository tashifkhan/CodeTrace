import type { Platform } from '../src/types/api'

export interface PageMeta {
  title: string
  description: string
  url: string
  type: 'website' | 'profile'
  jsonLd?: Record<string, unknown>
}

export const SITE_URL: string
export const SITE_NAME: string
export const DEFAULT_IMAGE: string
export const HOME_META: PageMeta
export const DASHBOARD_META: PageMeta
export const RESERVED: Set<string>
export function statsMeta(platform: Platform, username: string): PageMeta
export function publicProfileMeta(username: string, displayName?: string | null): PageMeta
export function fullTitle(title: string): string
export function metaForPath(pathname: string): PageMeta
