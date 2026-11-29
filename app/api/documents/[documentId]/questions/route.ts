import { NextRequest, NextResponse } from 'next/server'
import { requireUser } from '@/lib/api-auth'
import { badRequest, routeError } from '@/lib/route-response'
import { generateDocumentQuestions } from '@/lib/generateQuestions'

export const runtime = 'nodejs'

type Context = { params: Promise<{ documentId: string }> }

export async function POST(request: NextRequest, { params }: Context) {
  try {
    const user = await requireUser()
    const { documentId } = await params
    const body = await request.json() as Record<string, unknown>
    const count = typeof body.count === 'number' && Number.isInteger(body.count) ? body.count : 8
    const difficulty = typeof body.difficulty === 'string' ? body.difficulty : 'mixed'
    if (count < 1 || count > 20) return badRequest('Question count must be between 1 and 20.')
    if (!['mixed', 'beginner', 'intermediate', 'advanced'].includes(difficulty)) return badRequest('Choose a valid difficulty.')
    return NextResponse.json(await generateDocumentQuestions(user.id, documentId, count, difficulty))
  } catch (error) {
    return routeError(error)
  }
}
