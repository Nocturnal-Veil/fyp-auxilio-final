import { NextRequest, NextResponse } from 'next/server'
import { parseQuestionInput } from '@/lib/adminData'
import { requireAdmin } from '@/lib/api-auth'
import { badRequest, routeError } from '@/lib/route-response'
import { createAdminClient } from '@/lib/supabase-admin'

// Adds one question to an existing bank.
export async function POST(request: NextRequest) {
  try {
    const user = await requireAdmin()
    const body = await request.json() as Record<string, unknown>
    const topicId = typeof body.topicId === 'string' ? body.topicId : ''
    if (!topicId) return badRequest('Choose a question bank.')
    const parsed = parseQuestionInput(body)
    if (!parsed.question) return badRequest(parsed.error)

    const { data, error } = await createAdminClient().from('questions').insert({ ...parsed.question, topic_id: topicId, created_by: user.id }).select('id').single()
    if (error) throw error
    return NextResponse.json({ question: data }, { status: 201 })
  } catch (error) {
    return routeError(error)
  }
}
