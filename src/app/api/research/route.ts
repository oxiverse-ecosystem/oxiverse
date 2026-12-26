import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/authOptions'
import { prisma } from '@/lib/prisma'
import { slugify } from '@/lib/utils'
import { revalidatePath } from 'next/cache'
import { requireAdmin } from '@/lib/auth'

export const dynamic = 'force-dynamic'

// GET /api/research - List research papers
//
// Same visibility rule as /api/blog: published only by default; drafts require
// an admin session (?published=false|all).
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
    const authorSelect = (scope === 'false' || scope === 'all')
      ? { id: true, name: true, email: true }
      : { id: true, name: true }

    // COUNT(*) is a full scan of the filtered set and the expensive part, so
    // it runs only when actually paginating (page > 1) or on request. The
    // first page stays a single query.
    const wantTotal = searchParams.get('total') === 'true'
    const paginating = page > 1
    const rows = await prisma.researchPaper.findMany({
      where,
      take: limit + 1,
      skip: (page - 1) * limit,
      orderBy: { createdAt: 'desc' },
      include: {
        author: {
          select: authorSelect,
        },
      },
    })
    const hasMore = rows.length > limit
    const papers = hasMore ? rows.slice(0, limit) : rows
    const total = (wantTotal || paginating) ? await prisma.researchPaper.count({ where }) : null

    return NextResponse.json({
      papers,
      hasMore,
      pagination: {
        total,
        page,
        limit,
        pages: total === null ? null : Math.ceil(total / limit),
      },
    })
  } catch (error) {
    console.error('Error fetching research papers:', error)
    return NextResponse.json(
      { error: 'Failed to fetch research papers' },
      { status: 500 }
    )
  }
}

// POST /api/research - Create a new research paper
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

    // Double check user exists in DB
    const user = await prisma.user.findUnique({ where: { id: session.user.id } })
    if (!user) {
      return NextResponse.json(
        { error: 'Session invalid or user deleted. Please log out and log in again.' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { title, abstract, content, pdfUrl, published, imageUrl, imageDisplay, categoryId, tags } = body

    if (!title) {
      return NextResponse.json(
        { error: 'Title is required' },
        { status: 400 }
      )
    }

    const slug = slugify(title)

    // Check if slug already exists
    const existing = await prisma.researchPaper.findUnique({ where: { slug } })
    if (existing) {
      return NextResponse.json(
        { error: 'A paper with this title already exists' },
        { status: 400 }
      )
    }

    const paper = await prisma.researchPaper.create({
      data: {
        title,
        slug,
        abstract,
        content: content || '',
        pdfUrl: pdfUrl || null,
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
    revalidatePath('/research')
    revalidatePath('/sitemap.xml')

    return NextResponse.json(paper, { status: 201 })
  } catch (error) {
    console.error('Error creating research paper:', error)
    return NextResponse.json(
      { error: 'Failed to create research paper' },
      { status: 500 }
    )
  }
}
