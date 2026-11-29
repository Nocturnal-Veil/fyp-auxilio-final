import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { fromStoredQuestion, parseCsv, parseQuestionFile, toQuestionPayload } from './questionDrafts'

const header = 'difficulty,prompt,referenceAnswer,concepts\n'

describe('parseCsv()', () => {
  it('splits simple rows and columns', () => expect(parseCsv('a,b\nc,d')).toEqual([['a', 'b'], ['c', 'd']]))
  it('keeps commas, newlines and "" escapes inside quoted fields', () => {
    expect(parseCsv('"x, y","line1\nline2","say ""hi"""')).toEqual([['x, y', 'line1\nline2', 'say "hi"']])
  })
  it('handles Windows CRLF line endings and skips blank lines', () => expect(parseCsv('a,b\r\n\r\nc,d\r\n')).toEqual([['a', 'b'], ['c', 'd']]))
})

describe('parseQuestionFile()', () => {
  it('imports every question from computer_networks_question_bank.csv', () => {
    const content = readFileSync('testing-requirements/computer_networks_question_bank.csv', 'utf8')
    const drafts = parseQuestionFile('computer_networks_question_bank.csv', content)
    expect(drafts.length).toBeGreaterThan(0)
    expect(drafts[0]).toEqual({
      difficulty: 'beginner',
      prompt: 'What is a computer network?',
      referenceAnswer: 'A computer network is a group of interconnected devices that share data and resources.',
      concepts: [{ name: 'interconnected devices' }, { name: 'share data' }, { name: 'resources' }],
    })
  })
  it('imports a JSON array with string and object concepts', () => {
    const json = JSON.stringify([{ difficulty: 'advanced', question: 'What is BGP?', reference_answer: 'Border Gateway Protocol', concepts: ['Border Gateway', { name: 'routing' }] }])
    expect(parseQuestionFile('bank.json', json)[0]).toMatchObject({ difficulty: 'advanced', prompt: 'What is BGP?', concepts: [{ name: 'Border Gateway' }, { name: 'routing' }] })
  })
  it('accepts JSON shaped { "questions": [...] }', () => {
    const json = JSON.stringify({ questions: [{ prompt: 'Q?', referenceAnswer: 'A', concepts: ['A'] }] })
    expect(parseQuestionFile('bank.json', json)[0].difficulty).toBe('intermediate')
  })
  it('rejects CSV without a header row', () => expect(() => parseQuestionFile('bank.csv', 'beginner,Q?,A,a')).toThrow('CSV needs a header row'))
  it('rejects an invalid difficulty', () => expect(() => parseQuestionFile('bank.csv', `${header}expert,Q?,A,a`)).toThrow('Question 1: difficulty must be beginner, intermediate or advanced.'))
  it('rejects a question with no correct words', () => expect(() => parseQuestionFile('bank.csv', `${header}beginner,Q?,A,`)).toThrow('Question 1: add at least one correct word.'))
  it('rejects malformed JSON', () => expect(() => parseQuestionFile('bank.json', '{oops')).toThrow('The JSON file could not be read.'))
  it('rejects a file with no questions', () => expect(() => parseQuestionFile('bank.csv', header)).toThrow('The file has no questions.'))
})

describe('toQuestionPayload() / fromStoredQuestion()', () => {
  it('trims text and drops blank correct words', () => {
    expect(toQuestionPayload({ difficulty: 'beginner', prompt: ' What is DNS? ', referenceAnswer: ' Domain Name System ', concepts: [{ name: ' Domain Name ' }, { name: ' ' }] })).toEqual({
      difficulty: 'beginner',
      prompt: 'What is DNS?',
      referenceAnswer: 'Domain Name System',
      concepts: [{ name: 'Domain Name' }],
    })
  })
  it('maps a stored question row back to an editable draft', () => {
    expect(fromStoredQuestion({ difficulty: 'advanced', prompt: 'P', reference_answer: 'R', concepts: [{ name: 'x' }] })).toEqual({ difficulty: 'advanced', prompt: 'P', referenceAnswer: 'R', concepts: [{ name: 'x' }] })
  })
})
