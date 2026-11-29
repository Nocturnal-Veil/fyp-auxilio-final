import { NextRequest, NextResponse } from 'next/server'
import { requireUser } from '@/lib/api-auth'
import { routeError } from '@/lib/route-response'
import { DocumentInputError, ingestDocument, listDocuments, MAX_DOCUMENT_SIZE } from '@/lib/documents'

export const runtime = 'nodejs'

export async function GET() {
  try {
    const user = await requireUser()
    return NextResponse.json({ documents: await listDocuments(user.id) })
  } catch (error) {
    return routeError(error)
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireUser()
    let form: FormData
    try {
      form = await request.formData()
    } catch {
      // Bodies over the proxy limit arrive truncated, so parsing fails before validatePdf can run.
      const tooLarge = Number(request.headers.get('content-length') ?? 0) > MAX_DOCUMENT_SIZE
      return NextResponse.json({ error: tooLarge ? 'PDF files must be between 1 byte and 10 MB.' : 'The upload could not be read.' }, { status: 400 })
    }
    const file = form.get('file')
    if (!(file instanceof File)) return NextResponse.json({ error: 'Attach a PDF file in the file field.' }, { status: 400 })
    console.info('[documents] PDF upload received', {
      userId: user.id,
      name: file.name,
      type: file.type,
      size: file.size,
    })
    const document = await ingestDocument(user.id, file)
    return NextResponse.json({ document }, { status: 201 })
  } catch (error) {
    if (error instanceof DocumentInputError) {
      console.warn('[documents] PDF upload rejected', { reason: error.message })
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
    console.error('[documents] PDF upload failed', error)
    return routeError(error)
  }
}
