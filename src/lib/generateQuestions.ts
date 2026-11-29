import { createAdminClient } from '@/lib/supabase-admin'
import { createEmbeddings } from '@/lib/embeddings'
import { GENERATED_TOPIC_DESCRIPTION } from '@/lib/adminData'

type GeneratedConcept = { name: string; keywords: string[]; weight: number }
type GeneratedQuestion = {
  prompt: string
  difficulty: 'beginner' | 'intermediate' | 'advanced'
  topic: string
  referenceAnswer: string
  concepts: GeneratedConcept[]
}

function parseQuestions(content: string, count: number) {
  const cleaned = content.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim()
  const value = JSON.parse(cleaned) as { questions?: unknown }
  if (!Array.isArray(value.questions) || value.questions.length !== count) throw new Error('The model returned an incomplete question set.')
  const questions = value.questions.flatMap((item) => {
    if (!item || typeof item !== 'object') return []
    const question = item as Record<string, unknown>
    const prompt = typeof question.prompt === 'string' ? question.prompt.trim() : ''
    const difficulty = question.difficulty
    const topic = typeof question.topic === 'string' ? question.topic.trim() : ''
    const referenceAnswer = typeof question.referenceAnswer === 'string' ? question.referenceAnswer.trim() : ''
    const rawFactors = Array.isArray(question.correctnessFactors) ? question.correctnessFactors : []
    const factors = rawFactors.flatMap((factor) => {
      if (!factor || typeof factor !== 'object') return []
      const value = factor as Record<string, unknown>
      const name = typeof value.name === 'string' ? value.name.trim() : ''
      const keywords = Array.isArray(value.keywords)
        ? value.keywords.filter((keyword): keyword is string => typeof keyword === 'string' && Boolean(keyword.trim())).map((keyword) => keyword.trim())
        : []
      return name && keywords.length
        ? [{ name: name.slice(0, 160), keywords: keywords.slice(0, 8).map((keyword) => keyword.slice(0, 160)) }]
        : []
    })
    if (!prompt || !topic || !referenceAnswer) return []
    const normalizedDifficulty = ['beginner', 'intermediate', 'advanced'].includes(String(difficulty))
      ? difficulty as GeneratedQuestion['difficulty']
      : 'intermediate'
    if (!factors.length) return []
    return [{
      prompt: prompt.slice(0, 1000),
      difficulty: normalizedDifficulty,
      topic: topic.slice(0, 120),
      referenceAnswer: referenceAnswer.slice(0, 1600),
      concepts: factors.map((factor) => ({ ...factor, weight: 100 / factors.length })),
    }]
  })
  if (questions.length !== count) throw new Error('The model returned invalid interview questions.')
  return questions
}

export async function generateDocumentQuestions(userId: string, documentId: string, count: number, difficulty: string) {
  const admin = createAdminClient()
  const { data: document, error: documentError } = await admin.from('documents').select('id, user_id, original_name, status').eq('id', documentId).eq('user_id', userId).maybeSingle()
  if (documentError) throw documentError
  if (!document) throw new Error('Document not found.')
  if (document.status !== 'ready') throw new Error('Document is not ready for question generation.')

  const query = `Generate ${count} interview questions from the document titled ${document.original_name}.`
  const [queryEmbedding] = await createEmbeddings([query])
  const { data: chunks, error: matchError } = await admin.rpc('match_document_chunks', {
    p_document_id: documentId,
    p_user_id: userId,
    p_query_embedding: queryEmbedding,
    p_match_count: 10,
  })
  if (matchError) throw matchError
  if (!chunks?.length) throw new Error('No searchable content was found for this document.')

  const apiKey = process.env.OPENROUTER_API_KEY
  if (!apiKey) throw new Error('OPENROUTER_API_KEY is missing.')
  const schema = {
    name: 'interview_questions',
    strict: true,
    schema: {
      type: 'object',
      additionalProperties: false,
      required: ['questions'],
      properties: {
        questions: {
          type: 'array',
          minItems: count,
          maxItems: count,
          items: {
            type: 'object',
            additionalProperties: false,
            required: ['prompt', 'difficulty', 'topic', 'referenceAnswer', 'correctnessFactors'],
            properties: {
              prompt: { type: 'string', maxLength: 500 },
              difficulty: { type: 'string', enum: ['beginner', 'intermediate', 'advanced'] },
              topic: { type: 'string', maxLength: 120 },
              referenceAnswer: { type: 'string', maxLength: 600 },
              correctnessFactors: {
                type: 'array',
                minItems: 1,
                maxItems: 2,
                items: {
                  type: 'object',
                  additionalProperties: false,
                  required: ['name', 'keywords'],
                  properties: {
                    name: { type: 'string', maxLength: 120 },
                    keywords: { type: 'array', minItems: 1, maxItems: 4, items: { type: 'string', maxLength: 80 } },
                  },
                },
              },
            },
          },
        },
      },
    },
  }
  const model = process.env.OPENROUTER_MODEL || 'baidu/ernie-5.5-flash-preview:free'
  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model,
      // OpenRouter tries these in order when a model errors or is rate-limited.
      models: [model, process.env.OPENROUTER_FALLBACK_MODEL].filter(Boolean),
      temperature: 0.2,
      max_tokens: Math.max(8000, count * 1200),
      reasoning: { exclude: true },
      provider: { require_parameters: true },
      response_format: { type: 'json_schema', json_schema: schema },
      messages: [
        {
          role: 'system',
          content: 'Create exactly the requested number of concise interview questions using only the supplied excerpts. Use one or two objectively checkable answer factors per question, at most four short keywords per factor, and a reference answer under 600 characters. Do not add facts not present in the excerpts. Do not use the topic as a correctness factor unless it is itself the factual answer. Return the actual factual answer terms in correctnessFactors; do not omit or replace them with the topic. The server will distribute factor weights equally.',
        },
        { role: 'user', content: JSON.stringify({ count, difficulty, excerpts: chunks.map((chunk: { page_number: number; chunk_text: string }) => ({ page: chunk.page_number, text: chunk.chunk_text })) }) },
      ],
    }),
  })
  const payload = await response.json() as {
    choices?: Array<{ message?: { content?: string; refusal?: string | null }; finish_reason?: string }>
    error?: { message?: string }
  }
  if (!response.ok || payload.error?.message) throw new Error(`OpenRouter question generation failed: ${payload.error?.message || response.statusText}`)
  const content = payload.choices?.[0]?.message?.content
  if (!content) {
    const refusal = payload.choices?.[0]?.message?.refusal
    const finishReason = payload.choices?.[0]?.finish_reason
    throw new Error(`OpenRouter returned no question content${refusal ? ` (${refusal})` : ''}${finishReason ? `; finish reason: ${finishReason}` : ''}.`)
  }
  const questions = parseQuestions(content, count)
  const topicName = `${`Document: ${document.original_name}`.slice(0, 255)} (${documentId.slice(0, 8)})`
  // Topic names are unique, so regenerating from the same document reuses its topic.
  const { data: existingTopic, error: existingTopicError } = await admin.from('topics').select('id').eq('name', topicName).eq('created_by', userId).maybeSingle()
  if (existingTopicError) throw existingTopicError
  const { data: topic, error: topicError } = existingTopic
    ? { data: existingTopic, error: null }
    : await admin.from('topics').insert({ name: topicName, description: GENERATED_TOPIC_DESCRIPTION, created_by: userId }).select('id').single()
  if (topicError) throw topicError
  const { data: inserted, error: questionError } = await admin.from('questions').insert(questions.map((question) => ({
    topic_id: topic.id,
    document_id: documentId,
    difficulty: question.difficulty,
    prompt: question.prompt,
    reference_answer: question.referenceAnswer,
    concepts: question.concepts,
    created_by: userId,
  }))).select('id, prompt, difficulty, concepts')
  if (questionError) throw questionError
  return { topicId: topic.id, questions: inserted ?? [] }
}
