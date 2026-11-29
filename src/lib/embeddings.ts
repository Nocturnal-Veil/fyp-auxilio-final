const EMBEDDING_DIMENSIONS = 1536

export async function createEmbeddings(inputs: string[]) {
  const apiKey = process.env.OPENROUTER_API_KEY
  if (!apiKey) throw new Error('OPENROUTER_API_KEY is missing.')
  if (!inputs.length) return []

  const response = await fetch('https://openrouter.ai/api/v1/embeddings', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: process.env.OPENROUTER_EMBEDDING_MODEL || 'openai/text-embedding-3-small',
      input: inputs,
    }),
  })
  const payload = await response.json() as {
    data?: Array<{ embedding?: unknown; index?: number }>
    error?: { message?: string }
  }
  if (!response.ok || payload.error?.message) {
    throw new Error(`OpenRouter embeddings failed: ${payload.error?.message || response.statusText}`)
  }

  const embeddings = (payload.data ?? [])
    .sort((a, b) => (a.index ?? 0) - (b.index ?? 0))
    .map((item) => item.embedding)
  if (embeddings.length !== inputs.length || embeddings.some((item) => !Array.isArray(item) || item.length !== EMBEDDING_DIMENSIONS)) {
    throw new Error(`OpenRouter returned invalid embeddings; expected ${EMBEDDING_DIMENSIONS} dimensions.`)
  }
  return embeddings as number[][]
}

export const EMBEDDING_DIMENSIONS_VALUE = EMBEDDING_DIMENSIONS
