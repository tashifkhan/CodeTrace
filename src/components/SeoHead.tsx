import { useLayoutEffect } from 'react'
import { Helmet } from 'react-helmet-async'
import { DEFAULT_IMAGE, HOME_META, SITE_NAME, fullTitle, type PageMeta } from '../../shared/seo.js'

interface SeoHeadProps extends Partial<PageMeta> {
  title: string
  /** For pages that shouldn't be in search results: errors, sign-in, settings. */
  noindex?: boolean
}

export function SeoHead({
  title,
  description = HOME_META.description,
  url,
  type = 'website',
  jsonLd,
  noindex = false,
}: SeoHeadProps) {
  const heading = fullTitle(title)

  // index.html carries defaults for anything that doesn't run JavaScript.
  // React adds head tags next to them instead of replacing them, so a page
  // that sets its own has to clear the defaults.
  useLayoutEffect(() => {
    document.head.querySelectorAll('[data-default-head]').forEach((tag) => tag.remove())
  }, [])

  return (
    <Helmet>
      <title>{heading}</title>
      <meta name="description" content={description} />
      <meta name="robots" content={noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large'} />

      <meta property="og:title" content={heading} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={DEFAULT_IMAGE} />
      <meta property="og:type" content={type} />
      <meta property="og:site_name" content={SITE_NAME} />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={heading} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={DEFAULT_IMAGE} />

      {url && !noindex && <meta property="og:url" content={url} />}
      {url && !noindex && <link rel="canonical" href={url} />}
      {jsonLd && !noindex && (
        <script type="application/ld+json">{JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>
      )}
    </Helmet>
  )
}
