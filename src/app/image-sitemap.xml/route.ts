import { prisma } from '@/lib/prisma'

/**
 * /image-sitemap.xml — image entries for Google Images.
 *
 * Next 14's built-in `sitemap.ts` serializer drops the `images` field entirely
 * (see next/dist/build/webpack/loaders/metadata/resolve-route-data.js — it only
 * writes loc/lastmod/changefreq/priority), so the image namespace has to be
 * emitted by hand. Referenced from robots.txt alongside /sitemap.xml.
 */
export const revalidate = 3600

const BASE = 'https://oxiverse.com'

const esc = (s: string) =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

type Entry = { loc: string; images: string[] }

export async function GET() {
  const [blogs, papers, pages, posters] = await Promise.all([
    prisma.blog.findMany({
      where: { published: true, imageUrl: { not: null } },
      select: { slug: true, title: true, imageUrl: true },
    }),
    prisma.researchPaper.findMany({
      where: { published: true, imageUrl: { not: null } },
      select: { slug: true, title: true, imageUrl: true },
    }),
    prisma.cmsPage.findMany({
      where: { published: true, imageUrl: { not: null } },
      select: { slug: true, title: true, imageUrl: true },
    }),
    prisma.poster.findMany({ select: { title: true, imageUrl: true } }),
  ])

  const entries: Entry[] = []
  const push = (loc: string, items: { title: string; imageUrl: string | null }[]) => {
    const images = items.filter((i) => !!i.imageUrl).map((i) => i.imageUrl as string)
    if (images.length) entries.push({ loc, images })
  }

  for (const b of blogs) push(`${BASE}/blog/${b.slug}`, [b])
  for (const p of papers) push(`${BASE}/research/${p.slug}`, [{ title: p.title, imageUrl: p.imageUrl }])
  for (const pg of pages) push(`${BASE}/pages/${pg.slug}`, [pg])
  // All posters live on the single gallery page — one <url>, many images.
  push(`${BASE}/gallery`, posters)

  const body =
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n' +
    '        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n' +
    entries
      .map(
        (e) =>
          `  <url>\n    <loc>${esc(e.loc)}</loc>\n` +
          e.images.map((img) => `    <image:image>\n      <image:loc>${esc(img)}</image:loc>\n    </image:image>\n`).join('') +
          '  </url>\n'
      )
      .join('') +
    '</urlset>\n'

  return new Response(body, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400',
    },
  })
}
