// Client-side shape of a question while an admin edits it, plus CSV/JSON import.
// A concept is one correct word/phrase; the server gives each an equal share of 100.
export type ConceptDraft = { name: string }
export type QuestionDraft = { difficulty: string; prompt: string; referenceAnswer: string; concepts: ConceptDraft[] }

const DIFFICULTIES = ['beginner', 'intermediate', 'advanced']

export const emptyConcept = (): ConceptDraft => ({ name: '' })
export const emptyQuestion = (): QuestionDraft => ({ difficulty: 'intermediate', prompt: '', referenceAnswer: '', concepts: [emptyConcept()] })

export function toQuestionPayload(draft: QuestionDraft) {
  return {
    difficulty: draft.difficulty,
    prompt: draft.prompt.trim(),
    referenceAnswer: draft.referenceAnswer.trim(),
    concepts: draft.concepts.map((concept) => ({ name: concept.name.trim() })).filter((concept) => concept.name),
  }
}

export function fromStoredQuestion(question: { difficulty: string; prompt: string; reference_answer: string; concepts: Array<{ name: string }> }): QuestionDraft {
  return {
    difficulty: question.difficulty,
    prompt: question.prompt,
    referenceAnswer: question.reference_answer,
    concepts: (question.concepts ?? []).map((concept) => ({ name: concept.name })),
  }
}

// RFC 4180-style: quoted fields may contain commas, newlines and "" escapes.
export function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const char = text[i]
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') { field += '"'; i++ }
      else if (char === '"') quoted = false
      else field += char
    } else if (char === '"') quoted = true
    else if (char === ',') { row.push(field); field = '' }
    else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[i + 1] === '\n') i++
      row.push(field); rows.push(row); row = []; field = ''
    } else field += char
  }
  if (field || row.length) { row.push(field); rows.push(row) }
  return rows.filter((cells) => cells.some((cell) => cell.trim()))
}

const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '')

function draftFrom(item: Record<string, unknown>, rowLabel: string): QuestionDraft {
  const difficulty = text(item.difficulty).toLowerCase() || 'intermediate'
  const prompt = text(item.prompt) || text(item.question)
  const referenceAnswer = text(item.referenceAnswer) || text(item.reference_answer)
  if (!DIFFICULTIES.includes(difficulty)) throw new Error(`${rowLabel}: difficulty must be beginner, intermediate or advanced.`)
  if (!prompt || !referenceAnswer) throw new Error(`${rowLabel}: question and reference answer are required.`)
  const rawConcepts = Array.isArray(item.concepts) ? item.concepts : []
  // Each entry is a correct word: a string, or an object with a name.
  const concepts = rawConcepts
    .map((concept) => ({ name: typeof concept === 'string' ? concept.trim() : text((concept as Record<string, unknown> | null)?.name) }))
    .filter((concept) => concept.name)
  if (!concepts.length) throw new Error(`${rowLabel}: add at least one correct word.`)
  return { difficulty, prompt, referenceAnswer, concepts }
}

// CSV concepts cell: "word1 | word2 | word3"
function csvConcepts(cell: string) {
  return cell.split('|').map((part) => part.trim()).filter(Boolean)
}

export function parseQuestionFile(fileName: string, content: string): QuestionDraft[] {
  let items: Record<string, unknown>[]
  if (fileName.toLowerCase().endsWith('.json')) {
    let parsed: unknown
    try { parsed = JSON.parse(content) } catch { throw new Error('The JSON file could not be read.') }
    const list = Array.isArray(parsed) ? parsed : (parsed as { questions?: unknown })?.questions
    if (!Array.isArray(list)) throw new Error('JSON must be an array of questions or { "questions": [...] }.')
    items = list.filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
  } else {
    const [header, ...rows] = parseCsv(content)
    const columns = (header ?? []).map((column) => column.trim().toLowerCase())
    const at = (row: string[], ...names: string[]) => { const index = columns.findIndex((column) => names.includes(column)); return index >= 0 ? row[index] ?? '' : '' }
    if (!columns.includes('prompt') && !columns.includes('question')) throw new Error('CSV needs a header row: difficulty,prompt,referenceAnswer,concepts')
    items = rows.map((row) => ({
      difficulty: at(row, 'difficulty'),
      prompt: at(row, 'prompt', 'question'),
      referenceAnswer: at(row, 'referenceanswer', 'reference_answer', 'reference answer'),
      concepts: csvConcepts(at(row, 'concepts')),
    }))
  }
  if (!items.length) throw new Error('The file has no questions.')
  return items.map((item, index) => draftFrom(item, `Question ${index + 1}`))
}
