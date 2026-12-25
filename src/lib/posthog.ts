// Analytics loads after the page has finished loading, so it never competes
// with the app's own scripts and API calls. posthog sends the first pageview
// when it starts. It records the page URL, which lib/supabase has already
// cleared of sign-in tokens.
async function start() {
  try {
    const { default: posthog } = await import('posthog-js')
    posthog.init('phc_xxpoU7jHjt4nKAb4ygdiNwheukaBi7QvoAT4AsrdBcZC', {
      api_host: '/ph',
      ui_host: 'https://eu.posthog.com',
      defaults: '2026-05-30',
    })
  } catch {
    // Blocked or offline. The app works without analytics.
  }
}

function startWhenIdle() {
  // Safari has no requestIdleCallback.
  if ('requestIdleCallback' in window) window.requestIdleCallback(() => void start(), { timeout: 3000 })
  else setTimeout(() => void start(), 1000)
}

export function startAnalytics() {
  if (document.readyState === 'complete') startWhenIdle()
  else window.addEventListener('load', startWhenIdle, { once: true })
}
