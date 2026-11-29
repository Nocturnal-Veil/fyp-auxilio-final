import { NextRequest, NextResponse } from 'next/server'
import { requireUser } from '@/lib/api-auth'
import { routeError } from '@/lib/route-response'
import { createAdminClient } from '@/lib/supabase-admin'
import { QUESTION_BANKS, getQuestionBank, syncQuestionBank } from '@/lib/questionBanks'

export async function GET(request: NextRequest) {
  try {
    await requireUser()
    const topicId = request.nextUrl.searchParams.get('topicId')
    const bankSlug = request.nextUrl.searchParams.get('bankSlug')
    const difficulty = request.nextUrl.searchParams.get('difficulty') ?? 'mixed'
    if ((topicId || bankSlug) && !['mixed', 'beginner', 'intermediate', 'advanced'].includes(difficulty)) {
      return NextResponse.json({ error: 'Choose a valid difficulty.' }, { status: 400 })
    }

    const admin = createAdminClient()
    if (bankSlug) {
      const bank = getQuestionBank(bankSlug)
      if (!bank) return NextResponse.json({ error: 'Choose a valid question bank.' }, { status: 400 })
      const synced = await syncQuestionBank(admin, bank.slug)
      let query = admin.from('questions').select('id', { count: 'exact', head: true })
        .eq('source_bank', bank.slug).eq('is_active', true)
      if (difficulty !== 'mixed') query = query.eq('difficulty', difficulty)
      const { count, error } = await query
      if (error) throw error
      return NextResponse.json({ count: count ?? synced.count })
    }

    if (topicId) {
      let query = admin.from('questions').select('id', { count: 'exact', head: true }).eq('topic_id', topicId).eq('is_active', true)
      if (difficulty !== 'mixed') query = query.eq('difficulty', difficulty)
      const { count, error } = await query
      if (error) throw error
      return NextResponse.json({ count: count ?? 0 })
    }

    const { data: questions, error: questionsError } = await admin.from('questions').select('topic_id, document_id').eq('is_active', true)
    if (questionsError) throw questionsError
    const curatedTopicIds = [...new Set((questions ?? []).filter((question) => !question.document_id).map((question) => question.topic_id))]
    const { data, error } = curatedTopicIds.length
      ? await admin.from('topics').select('id, name, description').in('id', curatedTopicIds).order('name')
      : { data: [], error: null }
    if (error) throw error
    const bankNames = new Set(QUESTION_BANKS.map((bank) => bank.name.toLowerCase()))
    const existingTopics = (data ?? []).filter((topic) => !bankNames.has(topic.name.toLowerCase()))
    const bankCards = QUESTION_BANKS.map((bank) => ({
      id: `bank:${bank.slug}`,
      name: bank.name,
      description: bank.description,
      bankSlug: bank.slug,
    }))
    return NextResponse.json({ topics: [...existingTopics, ...bankCards] })
  } catch (error) {
    return routeError(error)
  }
}
