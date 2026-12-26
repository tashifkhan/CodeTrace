import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'

import handler, { cardHtml } from '../api/card.js'
import { HOME_META, fullTitle, metaForPath, statsMeta } from '../shared/seo.js'

const vercel = JSON.parse(readFileSync('vercel.json', 'utf8'))
const html = readFileSync('index.html', 'utf8')
const card = vercel.routes.find((route) => route.dest?.startsWith('/api/card'))
const matches = (pattern, value) => new RegExp(`^${pattern}$`).test(value)

test('each stats page has its own title, description and canonical', () => {
  const page = metaForPath('/leetcode/some_user')
  assert.equal(page.url, 'https://codetrace.xyz/leetcode/some_user')
  assert.equal(fullTitle(page.title), "some_user's LeetCode stats | CodeTrace")
  assert.notEqual(page.description, HOME_META.description)
})

test('the site name appears once in every title', () => {
  for (const meta of [HOME_META, statsMeta('github', 'a'), metaForPath('/someone')]) {
    assert.equal(fullTitle(meta.title).split('CodeTrace').length, 2)
  }
})

test('reserved, unknown and malformed paths fall back to the homepage', () => {
  for (const path of ['/', '/login', '/nope/x', '/github/%E0%A4%A', '/github/a/b']) {
    assert.equal(metaForPath(path), HOME_META)
  }
})

test('link previews escape the username', () => {
  const page = cardHtml('/github/%22%3E%3Cscript%3Ealert(1)%3C%2Fscript%3E')
  assert.ok(!page.includes('<script>'))
  assert.ok(page.includes('&lt;script&gt;'))
})

test('only link-preview bots are sent to the preview', () => {
  const [{ value }] = card.has
  for (const bot of ['Slackbot-LinkExpanding 1.0', 'WhatsApp/2.23', 'facebookexternalhit/1.1']) assert.ok(matches(value, bot), bot)
  const others = [
    'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15',
  ]
  for (const agent of others) assert.ok(!matches(value, agent), agent)
})

test('the preview route covers profiles and leaves files and the API alone', () => {
  for (const path of ['/github/torvalds', '/gfg/first.last', '/someone']) assert.ok(matches(card.src, path), path)
  for (const path of ['/', '/robots.txt', '/og-image.png', '/assets/index.js', '/api/github/x/stats']) {
    assert.ok(!matches(card.src, path), path)
  }
})

/** A link-preview bot asks for `path`: the route captures it, then the function runs. */
function preview(path) {
  const match = new RegExp(`^${card.src}$`).exec(path)
  if (!match) return null
  const out = {}
  handler(
    { url: card.dest.replace('$1', match[1]) },
    { setHeader() {}, status() { return this }, end(body) { out.html = body } },
  )
  const pick = (pattern) => pattern.exec(out.html)?.[1]
  return { title: pick(/<title>(.*?)<\/title>/), canonical: pick(/rel="canonical" href="(.*?)"/) }
}

test('a preview bot gets the page it asked for', () => {
  const cases = [
    ['/github/torvalds', 'torvalds&#39;s GitHub stats | CodeTrace', 'https://codetrace.xyz/github/torvalds'],
    ['/github/torvalds/', 'torvalds&#39;s GitHub stats | CodeTrace', 'https://codetrace.xyz/github/torvalds'],
    ['/gfg/first.last', 'first.last&#39;s GeeksforGeeks stats | CodeTrace', 'https://codetrace.xyz/gfg/first.last'],
    ['/gfg/a%20b', 'a b&#39;s GeeksforGeeks stats | CodeTrace', 'https://codetrace.xyz/gfg/a%20b'],
    ['/alice/', '@alice coding profile | CodeTrace', 'https://codetrace.xyz/alice'],
    ['/Alice', '@alice coding profile | CodeTrace', 'https://codetrace.xyz/alice'],
    ['/app', 'Look up coding stats by username | CodeTrace', 'https://codetrace.xyz/app'],
  ]
  for (const [path, title, canonical] of cases) assert.deepEqual(preview(path), { title, canonical }, path)
  assert.equal(preview('/'), null)
})

test('only a confirmed missing account is kept out of search', async () => {
  const { isMissingAccount } = await import('../src/lib/missingAccount.ts')
  // What the APIs answered for a made-up username on 26 December 2026.
  for (const message of [
    'User not found', 'user does not exist', 'username not found', "User 'zz' not found on GeeksForGeeks",
  ]) assert.ok(isMissingAccount(new Error(message)), message)
  for (const message of ['Rate limit exceeded. Try again in 30 seconds.', 'HTTP 502', 'Not Found', 'Failed to fetch']) {
    assert.ok(!isMissingAccount(new Error(message)), message)
  }
  assert.ok(!isMissingAccount(null))
})

test('index.html names no canonical URL, because it answers every path', () => {
  assert.ok(!html.includes('rel="canonical"'))
  assert.ok(!html.includes('property="og:url"'))
  assert.ok(existsSync('public/og-image.png'))
})
