/**
 * robots.txt as a route handler.
 *
 * Written by hand rather than via `robots.ts` because the MetadataRoute type has
 * no slot for custom directives — `other` is dropped by Next's serializer, so the
 * Content-Signal line never shipped. This also lets us advertise both sitemaps.
 */
export const dynamic = 'force-static'

export function GET() {
  const body = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin/',
    'Disallow: /api/',
    '',
    'Content-Signal: ai-train=yes, search=yes, ai-input=yes',
    '',
    'Sitemap: https://oxiverse.com/sitemap.xml',
    'Sitemap: https://oxiverse.com/image-sitemap.xml',
    '',
  ].join('\n')

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=0, s-maxage=3600',
    },
  })
}
