// Link previews. Slack, WhatsApp, LinkedIn and friends don't run JavaScript,
// so a shared stats page showed them the homepage's title. vercel.json sends
// only those bots here; people and search engines get the app.
import { DEFAULT_IMAGE, SITE_NAME, fullTitle, metaForPath } from '../shared/seo.js'

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
const escape = (value) => String(value).replace(/[&<>"']/g, (char) => ENTITIES[char])

export function cardHtml(pathname) {
  const meta = metaForPath(pathname)
  const title = escape(fullTitle(meta.title))
  const description = escape(meta.description)
  const url = escape(meta.url)
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${title}</title>
<meta name="description" content="${description}">
<link rel="canonical" href="${url}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${url}">
<meta property="og:type" content="${meta.type}">
<meta property="og:site_name" content="${SITE_NAME}">
<meta property="og:image" content="${DEFAULT_IMAGE}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
</head>
<body><h1>${title}</h1><p>${description}</p><p><a href="${url}">Open on ${SITE_NAME}</a></p></body>
</html>
`
}

export default function handler(req, res) {
  const { searchParams } = new URL(req.url || '/', 'https://codetrace.xyz')
  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  // Not stored at the CDN: people get a different response for the same URL.
  res.setHeader('Cache-Control', 'private, no-store')
  res.status(200).end(cardHtml(`/${searchParams.get('path') ?? ''}`))
}
