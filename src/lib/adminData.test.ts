import { describe, expect, it } from 'vitest'
import { parseQuestionInput } from './adminData'

const valid = { difficulty: 'beginner', prompt: 'What is TCP?', referenceAnswer: 'Transmission Control Protocol', concepts: [{ name: 'Transmission' }, { name: 'Control' }] }

describe('parseQuestionInput()', () => {
  it('accepts a valid question and splits 100 points across correct words', () => {
    expect(parseQuestionInput(valid).question?.concepts.map((c) => c.weight)).toEqual([50, 50])
  })
  it('rejects a missing prompt', () => {
    expect(parseQuestionInput({ ...valid, prompt: '  ' }).error).toBe('Every question needs a difficulty, question text, and reference answer.')
  })
  it('rejects an unknown difficulty', () => expect(parseQuestionInput({ ...valid, difficulty: 'expert' }).error).toBeDefined())
  it('rejects a question with no correct words', () => {
    expect(parseQuestionInput({ ...valid, concepts: [] }).error).toBe('Every question needs at least one correct word.')
  })
  it('rejects a non-object body', () => expect(parseQuestionInput(null).error).toBeDefined())
})
