import { MetadataRoute } from 'next'
import { prisma } from '@/lib/prisma'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = 'https://oxiverse.com'

  // Fetch all published blogs
  const blogs = await prisma.blog.findMany({
    where: { published: true },
    select: { slug: true, updatedAt: true },
  })

  // Fetch all published research papers
  const researchPapers = await prisma.researchPaper.findMany({
    where: { published: true },
    select: { slug: true, updatedAt: true },
  })

  // Fetch all published CMS pages
  const cmsPages = await prisma.cmsPage.findMany({
    where: { published: true },
    select: { slug: true, updatedAt: true },
  })

  // Fetch all projects for docs
  const projects = await prisma.project.findMany({
    select: { slug: true, link: true, updatedAt: true },
  })

  // Static routes. No lastModified here: a build timestamp is identical for
  // every URL on every deploy, which teaches crawlers to ignore lastmod.
  // Pages that must revalidate carry real DB timestamps below.
  const routes = [
    '',
    '/blog',
    '/research',
    '/privacy',
    '/terms',
    '/license',
    '/docs',
    '/cofounder',
    '/contributing',
    '/faq',
    '/about',
    '/contact',
    '/gallery',
    '/operator',
    '/monetization',
    '/revenue',
    '/intern',
    '/pages',
    '/banners',
  ].map((route) => ({
    url: `${baseUrl}${route}`,
    changeFrequency: 'weekly' as const,
    priority: route === '' ? 1 : route.startsWith('/pages') || route === '/banners' ? 0.4 : 0.8,
  }))

  // NOTE: image entries are NOT emitted here. Next 14's sitemap serializer
  // (next/dist/build/webpack/loaders/metadata/resolve-route-data.js) only
  // writes loc/lastmod/changefreq/priority and silently drops `images`, so
  // image sitemap entries come from /image-sitemap.xml instead.
  const blogRoutes = blogs.map((blog) => ({
    url: `${baseUrl}/blog/${blog.slug}`,
    lastModified: blog.updatedAt,
    changeFrequency: 'weekly' as const,
    priority: 0.7,
  }))

  const researchRoutes = researchPapers.map((paper) => ({
    url: `${baseUrl}/research/${paper.slug}`,
    lastModified: paper.updatedAt,
    changeFrequency: 'weekly' as const,
    priority: 0.7,
  }))

  const cmsPageRoutes = cmsPages.map((page) => ({
    url: `${baseUrl}/pages/${page.slug}`,
    lastModified: page.updatedAt,
    changeFrequency: 'weekly' as const,
    priority: 0.6,
  }))

  // Documentation routes (canonical host: docs.oxiverse.com)
  const docRoutes: MetadataRoute.Sitemap = []
  for (const project of projects) {
    docRoutes.push({
      url: `https://docs.oxiverse.com/${project.slug}`,
      lastModified: project.updatedAt,
      changeFrequency: 'weekly' as const,
      priority: 0.6,
    })

    // Try to discover sub-pages from GitHub
    if (project.link?.includes('codeberg.org')) {
      const repoPath = project.link.replace('https://codeberg.org/', '').replace(/\/$/, '')
      try {
        // We only fetch main/master for the sitemap to avoid excessive API calls
        const res = await fetch(`https://codeberg.org/api/v1/repos/${repoPath}/git/trees/main?recursive=true`)
        if (res.ok) {
          const data = await res.json()
          if (data && Array.isArray(data.tree)) {
            data.tree
              .filter((item: any) => item.path.startsWith('docs/') && item.path.toLowerCase().endsWith('.md'))
              .forEach((item: any) => {
                const relativePath = item.path.replace('docs/', '').replace('.md', '')
                if (relativePath.toLowerCase() !== 'readme' && relativePath.toLowerCase() !== 'index') {
                  docRoutes.push({
                    url: `https://docs.oxiverse.com/${project.slug}/${relativePath}`,
                    lastModified: project.updatedAt,
                    changeFrequency: 'weekly' as const,
                    priority: 0.5,
                  })
                }
              })
          }
        }
      } catch (e) {
        // Skip on error
      }
    }
  }

  return [...routes, ...blogRoutes, ...researchRoutes, ...cmsPageRoutes, ...docRoutes]
}
