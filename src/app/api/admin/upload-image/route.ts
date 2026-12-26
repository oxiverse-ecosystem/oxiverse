import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { saveFile, UnsupportedUploadError, UPLOAD_FOLDERS } from '@/lib/storage'
import { requireAdmin } from '@/lib/auth'

export async function POST(req: NextRequest) {
  const guard = await requireAdmin()
  if (guard) return guard
  try {

    const formData = await req.formData()
    const file = formData.get('file') as File
    const requestedFolder = (formData.get('type') as string) || 'blog'

    if (!file) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 })
    }

    // The client picks the folder, so it is clamped to a known set before it is
    // ever used as a storage path (see UPLOAD_FOLDERS in lib/storage).
    const folder = UPLOAD_FOLDERS.has(requestedFolder) ? requestedFolder : 'images'

    // saveFile validates by magic bytes and enforces size caps; it throws
    // UnsupportedUploadError (415/413) rather than trusting the client's MIME.
    const result = await saveFile(file, folder)

    // Log the asset in the database using the DETECTED type, not the claimed one.
    await prisma.mediaAsset.create({
      data: {
        fileName: file.name,
        url: result.url,
        type: result.contentType,
        category: folder,
        size: file.size,
      }
    })

    return NextResponse.json(result)
  } catch (err: any) {
    if (err instanceof UnsupportedUploadError) {
      return NextResponse.json({ error: err.message }, { status: err.status })
    }
    console.error('Upload Error:', err)
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 })
  }
}
