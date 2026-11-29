import type { SupabaseClient } from '@supabase/supabase-js'

export const QUESTION_BANKS = [
  { slug: 'devops', table: 'devops_questions', name: 'DevOps', description: 'Cloud infrastructure, containers, automation, networking, and reliable operations.' },
  { slug: 'web_dev', table: 'webdev_questions', name: 'Web Developer', description: 'Frontend fundamentals, browser behavior, accessibility, and application security.' },
  { slug: 'ai_engineer', table: 'aiengineer_questions', name: 'AI Engineer', description: 'Machine learning, embeddings, RAG, evaluation, reliability, and responsible AI.' },
  { slug: 'system_design', table: 'systemdesign_questions', name: 'System Design', description: 'Scalability, reliability, storage, messaging, and distributed system trade-offs.' },
  { slug: 'qa_engineer', table: 'qaengineer_questions', name: 'QA Engineer', description: 'Test design, automation, API quality, release risk, and test data.' },
] as const

export type QuestionBankSlug = typeof QUESTION_BANKS[number]['slug']

export function getQuestionBank(slug: unknown) {
  return QUESTION_BANKS.find((bank) => bank.slug === slug) ?? null
}

/**
 * The source banks store follow-up criteria as semicolon-delimited text, while
 * public.questions stores this field as JSONB and requires a JSON array.
 */
export function parseFollowUpExpectedConcepts(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.filter((part): part is string => typeof part === 'string')
      .map((part) => part.trim()).filter(Boolean)
  }
  if (typeof value !== 'string' || !value.trim()) return []

  const trimmed = value.trim()
  if (trimmed.startsWith('[')) {
    try {
      const parsed: unknown = JSON.parse(trimmed)
      if (Array.isArray(parsed)) {
        return parsed.filter((part): part is string => typeof part === 'string')
          .map((part) => part.trim()).filter(Boolean)
      }
    } catch {
      // Fall back to the source-table delimiter format below.
    }
  }

  return trimmed.split(/[;,|]/).map((part) => part.trim()).filter(Boolean)
}

export async function syncQuestionBank(admin: SupabaseClient, slug: QuestionBankSlug) {
  const bank = getQuestionBank(slug)
  if (!bank) throw new Error('The selected question bank is not supported.')

  const { data: rows, error: sourceError } = await admin
    .from(bank.table)
    .select('*')
    .order('id', { ascending: true })
  if (sourceError) {
    if (sourceError.code === '42501') {
      throw new Error(`The server cannot read ${bank.table} yet. Apply migration 012_question_bank_permissions.sql in Supabase.`)
    }
    throw new Error(`Could not read ${bank.table}. Confirm that the table exists and has the finalized question-bank columns.`)
  }

  const validRows = (rows ?? []).flatMap((row: Record<string, unknown>) => {
    const sourceId = row.id
    const promptValue = typeof row.prompt === 'string' ? row.prompt : row.question
    const answerValue = typeof row.reference_answer === 'string' ? row.reference_answer : row.answer
    const prompt = typeof promptValue === 'string' ? promptValue.trim() : ''
    const referenceAnswer = typeof answerValue === 'string' ? answerValue.trim() : ''
    const requestedDifficulty = typeof row.difficulty === 'string' ? row.difficulty.toLowerCase().trim() : ''
    const difficulty = requestedDifficulty === 'hard' ? 'advanced' : requestedDifficulty
    if (sourceId === null || sourceId === undefined || !prompt || !referenceAnswer ||
        !['beginner', 'intermediate', 'advanced'].includes(difficulty)) return []

    return [{
      source_bank: slug,
      source_question_id: String(sourceId),
      topic_id: null as string | null,
      category: typeof row.category === 'string' ? row.category : null,
      prompt,
      reference_answer: referenceAnswer,
      field_slug: typeof row.field_slug === 'string' ? row.field_slug : slug,
      competency: typeof row.competency === 'string' ? row.competency : typeof row.category === 'string' ? row.category : bank.name,
      difficulty,
      evaluation_criteria: typeof row.evaluation_criteria === 'string' ? row.evaluation_criteria : null,
      counterquestion_text: typeof row.counterquestion_text === 'string' ? row.counterquestion_text : null,
      followup_expected_concepts: parseFollowUpExpectedConcepts(row.followup_expected_concepts),
      max_counterquestions: typeof row.max_counterquestions === 'number' && Number.isInteger(row.max_counterquestions)
        ? Math.max(0, row.max_counterquestions)
        : 1,
      concepts: Array.isArray(row.concepts) ? row.concepts : [],
      is_active: true,
      document_id: null,
      parent_question_id: null,
    }]
  })

  if (!validRows.length) throw new Error(`${bank.table} has no usable questions. Check prompt, reference_answer, difficulty, and id values.`)

  const { data: topic, error: topicError } = await admin
    .from('topics')
    .upsert({ name: bank.name, description: bank.description }, { onConflict: 'name', ignoreDuplicates: true })
    .select('id')
    .maybeSingle()
  if (topicError) throw new Error(`Could not prepare the ${bank.name} topic.`)
  let topicId = topic?.id
  if (!topicId) {
    const { data: existingTopic, error: findTopicError } = await admin
      .from('topics').select('id').eq('name', bank.name).single()
    if (findTopicError) throw new Error(`Could not find the ${bank.name} topic.`)
    topicId = existingTopic.id
  }

  const rowsWithTopic = validRows.map((row) => ({ ...row, topic_id: topicId }))
  const { error: syncError } = await admin.from('questions')
    .upsert(rowsWithTopic, { onConflict: 'source_bank,source_question_id' })
  if (syncError) {
    if (syncError.code === '42P10') {
      throw new Error('Question-bank upsert index is missing or outdated. Apply migration 013_repair_question_bank_upsert_index.sql, then try again.')
    }
    if (syncError.code === '23514') {
      throw new Error(`A questions-table check constraint rejected ${bank.name} rows (${syncError.message}). The sync sends follow-up expected concepts as a JSON array.`)
    }
    throw new Error(`Could not sync ${bank.table} into the app question bank (database error ${syncError.code ?? 'unknown'}). Check migrations 010 and 013.`)
  }

  const activeSourceIds = new Set(validRows.map((row) => row.source_question_id))
  const { data: previouslySynced, error: previousError } = await admin.from('questions')
    .select('id,source_question_id').eq('source_bank', slug)
  if (previousError) throw new Error(`Could not verify the ${bank.name} question-bank sync.`)
  const staleQuestionIds = (previouslySynced ?? [])
    .filter((row) => !activeSourceIds.has(row.source_question_id))
    .map((row) => row.id)
  if (staleQuestionIds.length) {
    const { error: deactivateError } = await admin.from('questions')
      .update({ is_active: false }).in('id', staleQuestionIds)
    if (deactivateError) throw new Error(`Could not deactivate removed ${bank.name} questions.`)
  }

  return { bank, topicId: String(topicId), count: validRows.length }
}
