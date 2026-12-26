import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/authOptions'
import { prisma } from '@/lib/prisma'
import { slugify } from '@/lib/utils'
import { revalidatePath } from 'next/cache'
import { requireAdmin } from '@/lib/auth'

export const dynamic = 'force-dynamic'

// GET /api/blog - List blog posts
//
// Visibility rule: the public default is PUBLISHED ONLY. Drafts require an
// admin session, because an unauthenticated bare GET otherwise returns every
// unpublished post (with author emails) to anyone who asks.
//   ?published=true   -> published only (public)
//   ?published=false  -> drafts only   (admin)
//   ?published=all    -> everything    (admin, used by the /admin list)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const scope = searchParams.get('published')
    const limit = Math.max(1, Math.min(100, parseInt(searchParams.get('limit') || '10') || 10))
    const page = Math.max(1, parseInt(searchParams.get('page') || '1') || 1)

    if (scope === 'false' || scope === 'all') {
      const guard = await requireAdmin()
      if (guard) return guard
    }

    const where = scope === 'all' ? {} : { published: scope === 'false' ? false : true }

    // Author email is administrative data: only an authenticated admin sees it.
    // A public listing must not hand out the editor's address.
    const authorSelect = (scope === 'false' || scope === 'all')
      ? { id: true, name: true, email: true }
      : { id: true, name: true }

    // Fetch one extra row to derive "has more" instead of running a COUNT(*).
    // COUNT(*) over the filtered set is the expensive part (full scan), so we
    // only run it when the caller is actually paginating (page > 1, where the
    // total/pages matter for "next/prev") or asks for it explicitly. The first
    // page of a list stays a single query.
    const wantTotal = searchParams.get('total') === 'true'
    const paginating = page > 1
    const rows = await prisma.blog.findMany({
      where,
      take: limit + 1,
      skip: (page - 1) * limit,
      orderBy: { createdAt: 'desc' },
      include: {
        author: {
          select: authorSelect,
        },
        category: {
          select: { name: true }
        }
      },
    })
    const hasMore = rows.length > limit
    const blogs = hasMore ? rows.slice(0, limit) : rows
    const total = (wantTotal || paginating) ? await prisma.blog.count({ where }) : null

    return NextResponse.json({
      blogs,
      hasMore,
      pagination: {
        total,
        page,
        limit,
        pages: total === null ? null : Math.ceil(total / limit),
      },
    })
  } catch (error) {
    console.error('Error fetching blogs:', error)
    return NextResponse.json(
      { error: 'Failed to fetch blogs' },
      { status: 500 }
    )
  }
}

// POST /api/blog - Create a new blog post
export async function POST(request: NextRequest) {
  const guard = await requireAdmin()
  if (guard) return guard
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Double check user exists in DB (to handle session-DB mismatch after resets)
    const user = await prisma.user.findUnique({ where: { id: session.user.id } })
    if (!user) {
      return NextResponse.json(
        { error: 'Session invalid or user deleted. Please log out and log in again.' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { title, excerpt, content, published, imageUrl, imageDisplay, categoryId, tags } = body

    if (!title) {
      return NextResponse.json(
        { error: 'Title is required' },
        { status: 400 }
      )
    }

    const slug = slugify(title)

    // Check if slug already exists
    const existing = await prisma.blog.findUnique({ where: { slug } })
    if (existing) {
      return NextResponse.json(
        { error: 'A post with this title already exists' },
        { status: 400 }
      )
    }

    const blog = await prisma.blog.create({
      data: {
        title,
        slug,
        excerpt,
        content: content || '',
        published: published || false,
        publishedAt: published ? new Date() : null,
        imageUrl,
        imageDisplay: imageDisplay || 'cover',
        authorId: session.user.id,
        categoryId: categoryId || null,
        tags: tags ? {
          connect: tags.map((tagId: string) => ({ id: tagId }))
        } : undefined,
      },
      include: {
        author: {
          select: { id: true, name: true, email: true },
        },
        category: true,
        tags: true,
      },
    })

    revalidatePath('/')
    revalidatePath('/blog')
    revalidatePath('/sitemap.xml')

    return NextResponse.json(blog, { status: 201 })
  } catch (error) {
    console.error('Error creating blog:', error)
    return NextResponse.json(
      { error: 'Failed to create blog' },
      { status: 500 }
    )
  }
}
