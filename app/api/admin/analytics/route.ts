import { NextResponse } from 'next/server'
import { GENERATED_TOPIC_DESCRIPTION } from '@/lib/adminData'
import { requireAdmin } from '@/lib/api-auth'
import { routeError } from '@/lib/route-response'
import { createAdminClient } from '@/lib/supabase-admin'

// Bank questions ranked by how badly learners score on them.
// shortcut: aggregates every answer in memory; move to a SQL view once answers reach the tens of thousands.
export async function GET() {
  try {
    await requireAdmin()
    const admin = createAdminClient()
    const [{ data: questions, error: questionsError }, { data: answers, error: answersError }] = await Promise.all([
      admin.from('questions').select('id, topic_id, prompt, difficulty, topics(name, description)').is('document_id', null).is('parent_question_id', null),
      admin.from('session_answers').select('question_id, correctness_score, overall_score, missing_concepts'),
    ])
    if (questionsError) throw questionsError
    if (answersError) throw answersError

    const stats = new Map<string, { total: number; attempts: number; missed: Map<string, number> }>()
    for (const answer of answers ?? []) {
      const entry = stats.get(answer.question_id) ?? { total: 0, attempts: 0, missed: new Map() }
      entry.total += Number(answer.overall_score ?? answer.correctness_score)
      entry.attempts += 1
      for (const concept of answer.missing_concepts ?? []) entry.missed.set(concept, (entry.missed.get(concept) ?? 0) + 1)
      stats.set(answer.question_id, entry)
    }

    const rows = (questions ?? []).flatMap((question) => {
      const topic = question.topics as unknown as { name: string; description: string | null } | null
      const entry = stats.get(question.id)
      if (!entry || topic?.description === GENERATED_TOPIC_DESCRIPTION) return []
      return [{
        id: question.id,
        topicId: question.topic_id,
        bank: topic?.name ?? '',
        prompt: question.prompt,
        difficulty: question.difficulty,
        attempts: entry.attempts,
        averageScore: Math.round(entry.total / entry.attempts),
        mostMissed: [...entry.missed.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([name, count]) => ({ name, count })),
      }]
    })
    rows.sort((a, b) => a.averageScore - b.averageScore || b.attempts - a.attempts)
    return NextResponse.json({ questions: rows.slice(0, 50) })
  } catch (error) {
    return routeError(error)
  }
}
