import { NextRequest, NextResponse } from 'next/server'
import { requireUser } from '@/lib/api-auth'
import { badRequest, routeError } from '@/lib/route-response'
import { createAdminClient } from '@/lib/supabase-admin'
import { getQuestionBank, syncQuestionBank } from '@/lib/questionBanks'

export async function GET() {
  try {
    const user = await requireUser()
    const admin = createAdminClient()
    const { data: sessions, error } = await admin
      .from('interview_sessions')
      .select('id, topic_id, document_id, status, overall_score, started_at, completed_at, question_ids')
      .eq('user_id', user.id)
      .order('started_at', { ascending: false })
    if (error) throw error

    const topicIds = [...new Set((sessions ?? []).map((session) => session.topic_id))]
    const { data: topics, error: topicsError } = topicIds.length
      ? await admin.from('topics').select('id, name').in('id', topicIds)
      : { data: [], error: null }
    if (topicsError) throw topicsError
    const topicNames = new Map((topics ?? []).map((topic) => [topic.id, topic.name]))

    // Follow-ups are inactive, so "Practice again" must replay only the original questions.
    const allQuestionIds = [...new Set((sessions ?? []).flatMap((session) => session.question_ids))]
    const { data: followUps, error: followUpsError } = allQuestionIds.length
      ? await admin.from('questions').select('id').in('id', allQuestionIds).not('parent_question_id', 'is', null)
      : { data: [], error: null }
    if (followUpsError) throw followUpsError
    const followUpIds = new Set((followUps ?? []).map((question) => question.id))

    return NextResponse.json({
      sessions: (sessions ?? []).map((session) => {
        const originalQuestionIds = session.question_ids.filter((id: string) => !followUpIds.has(id))
        return {
          ...session,
          question_ids: originalQuestionIds,
          topicName: topicNames.get(session.topic_id) ?? 'Unknown topic',
          questionCount: originalQuestionIds.length,
        }
      }),
    })
  } catch (error) {
    return routeError(error)
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireUser()
    const body = await request.json() as {
      topicId?: string
      bankSlug?: string
      documentId?: string
      questionIds?: string[]
      difficulty?: string
      questionCount?: number
    }
    let topicId = body.topicId
    let sourceBankSlug: string | null = null
    if (body.bankSlug) {
      const bank = getQuestionBank(body.bankSlug)
      if (!bank) return badRequest('Choose a valid question bank.')
      const synced = await syncQuestionBank(createAdminClient(), bank.slug)
      topicId = synced.topicId
      sourceBankSlug = bank.slug
    }
    if (!topicId || (body.bankSlug && body.documentId)) return badRequest('Choose one valid topic or question bank to start a session.')
    const difficulty = body.difficulty ?? 'mixed'
    if (!['mixed', 'beginner', 'intermediate', 'advanced'].includes(difficulty)) return badRequest('Choose a valid difficulty.')
    const requestedCount = body.questionCount ?? (body.questionIds?.length || 8)
    if (!Number.isInteger(requestedCount) || requestedCount < 1) return badRequest('Enter a whole number of questions greater than zero.')

    const admin = createAdminClient()
    const questionsQuery = admin.from('questions').select('id, document_id').eq('topic_id', topicId).eq('is_active', true)
    if (sourceBankSlug) questionsQuery.eq('source_bank', sourceBankSlug)
    if (difficulty !== 'mixed') questionsQuery.eq('difficulty', difficulty)
    const { data: questions, error: questionsError } = body.questionIds?.length
      ? await questionsQuery.in('id', body.questionIds)
      : await questionsQuery
    if (questionsError) throw questionsError
    if (!questions?.length) return badRequest('No active questions match this topic and difficulty. Choose another difficulty or topic.')
    if (requestedCount > questions.length) return badRequest(`Only ${questions.length} question${questions.length === 1 ? '' : 's'} are available for this topic and difficulty.`)
    if (body.documentId) {
      const { data: document, error: documentError } = await admin.from('documents').select('id').eq('id', body.documentId).eq('user_id', user.id).maybeSingle()
      if (documentError) throw documentError
      if (!document || questions.some((question) => question.document_id !== body.documentId)) return badRequest('The selected document questions are invalid.')
    }

    if (body.questionIds?.length && new Set(body.questionIds).size !== questions.length) return badRequest('The selected interview questions are invalid.')
    const questionIds = questions.map((question) => question.id).sort(() => Math.random() - 0.5).slice(0, requestedCount)
    const { data: session, error: sessionError } = await admin
      .from('interview_sessions')
      .insert({ user_id: user.id, topic_id: topicId, document_id: body.documentId ?? null, question_ids: questionIds })
      .select('id')
      .single()
    if (sessionError) throw sessionError
    return NextResponse.json({ session }, { status: 201 })
  } catch (error) {
    return routeError(error)
  }
}
