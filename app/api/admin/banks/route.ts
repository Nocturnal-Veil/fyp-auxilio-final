import { NextRequest, NextResponse } from 'next/server'
import { loadBanks, parseQuestionInput } from '@/lib/adminData'
import { requireAdmin } from '@/lib/api-auth'
import { badRequest, routeError } from '@/lib/route-response'
import { createAdminClient } from '@/lib/supabase-admin'

export async function GET() {
  try {
    await requireAdmin()
    return NextResponse.json({ banks: await loadBanks(createAdminClient()) })
  } catch (error) {
    return routeError(error)
  }
}

// Creates a bank and all its questions; the bank is removed again if the questions fail.
export async function POST(request: NextRequest) {
  try {
    const user = await requireAdmin()
    const body = await request.json() as Record<string, unknown>
    const name = typeof body.name === 'string' ? body.name.trim() : ''
    const description = typeof body.description === 'string' ? body.description.trim() : ''
    if (!name) return badRequest('Give the question bank a name.')
    if (!Array.isArray(body.questions) || !body.questions.length) return badRequest('Add at least one question.')

    const questions = []
    for (const [index, item] of body.questions.entries()) {
      const parsed = parseQuestionInput(item)
      if (!parsed.question) return badRequest(`Question ${index + 1}: ${parsed.error}`)
      questions.push(parsed.question)
    }

    const admin = createAdminClient()
    const { data: existing, error: existingError } = await admin.from('topics').select('id').ilike('name', name).maybeSingle()
    if (existingError) throw existingError
    if (existing) return badRequest('A question bank with this name already exists.')

    const { data: topic, error: topicError } = await admin.from('topics').insert({ name, description: description || null, created_by: user.id }).select('id').single()
    if (topicError) throw topicError
    const { error: questionsError } = await admin.from('questions').insert(questions.map((question) => ({ ...question, topic_id: topic.id, created_by: user.id })))
    if (questionsError) {
      await admin.from('topics').delete().eq('id', topic.id)
      throw questionsError
    }
    return NextResponse.json({ bank: topic }, { status: 201 })
  } catch (error) {
    return routeError(error)
  }
}
