import { NextRequest, NextResponse } from 'next/server'
import { requireUser } from '@/lib/api-auth'
import { DocumentInputError, deleteDocument } from '@/lib/documents'
import { routeError } from '@/lib/route-response'

export const runtime = 'nodejs'

type Context = { params: Promise<{ documentId: string }> }

export async function DELETE(_request: NextRequest, { params }: Context) {
  try {
    const user = await requireUser()
    const { documentId } = await params
    await deleteDocument(user.id, documentId)
    return NextResponse.json({ deleted: true })
  } catch (error) {
    if (error instanceof DocumentInputError) {
      return NextResponse.json({ error: error.message }, { status: 404 })
    }
    return routeError(error)
  }
}
