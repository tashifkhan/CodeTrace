// Supabase pauses a free project after a week with too little database activity,
// and then sign-in and every saved username page stop working. The crons in
// vercel.json call this a few times a day. It reads the real tables, because a
// call that never reaches the database may not count as activity.
const TABLES = ['public_profiles', 'profile_configs']

async function readTable(table) {
  const key = process.env.VITE_SUPABASE_ANON_KEY
  const url = new URL(`/rest/v1/${table}?select=id&limit=1`, process.env.VITE_SUPABASE_URL)
  const response = await fetch(url, { headers: { apikey: key }, signal: AbortSignal.timeout(8000) })
  await response.arrayBuffer()
  if (!response.ok) throw new Error(`${table} answered ${response.status}`)
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (!process.env.VITE_SUPABASE_URL || !process.env.VITE_SUPABASE_ANON_KEY) {
    console.error('keepalive: VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY is not set')
    res.status(500).json({ ok: false })
    return
  }
  const results = await Promise.allSettled(TABLES.map(readTable))
  const failed = results.filter((result) => result.status === 'rejected')
  // A failed run shows up as an error in the Vercel cron logs.
  failed.forEach(({ reason }) => console.error('keepalive:', reason.message, reason.cause?.code ?? ''))
  res.status(failed.length ? 502 : 200).json({ ok: failed.length === 0 })
}
