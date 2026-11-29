// Self-check for question import: node --experimental-strip-types src/lib/questionDrafts.check.ts
import assert from 'node:assert/strict'
import { parseCsv, parseQuestionFile, toQuestionPayload } from './questionDrafts.ts'
import { scoreCorrectness, toCorrectWords } from './scoring.ts'

assert.deepEqual(parseCsv('a,"b, c","say ""hi"""\r\n"multi\nline",x,y\n'), [['a', 'b, c', 'say "hi"'], ['multi\nline', 'x', 'y']])

const csv = 'difficulty,prompt,referenceAnswer,concepts\nbeginner,"What is a cache?","Fast storage, close to the CPU","fast storage | CPU"\n'
const [fromCsv] = parseQuestionFile('bank.csv', csv)
assert.equal(fromCsv.referenceAnswer, 'Fast storage, close to the CPU')
assert.deepEqual(toQuestionPayload(fromCsv).concepts, [{ name: 'fast storage' }, { name: 'CPU' }])

const [fromJson] = parseQuestionFile('bank.json', JSON.stringify({ questions: [{ question: 'Q?', reference_answer: 'A', concepts: ['X', { name: 'Y' }] }] }))
assert.equal(fromJson.difficulty, 'intermediate')
assert.deepEqual(toQuestionPayload(fromJson).concepts, [{ name: 'X' }, { name: 'Y' }])

assert.throws(() => parseQuestionFile('bank.json', '[{"prompt":"Q?","referenceAnswer":"A","concepts":[]}]'), /at least one correct word/)
assert.throws(() => parseQuestionFile('bank.csv', 'difficulty,prompt,referenceAnswer,concepts\nexpert,Q,A,X'), /difficulty/)

// Server rubric: weights and synonyms from the client are ignored, duplicates dropped, 100 split equally.
const words = toCorrectWords([{ name: 'Jinnah', keywords: ['Quaid'], weight: 90 }, { name: '1947' }, { name: 'jinnah' }, { name: 'Lahore' }])
assert.deepEqual(words.map((word) => word.name), ['Jinnah', '1947', 'Lahore'])
assert.ok(words.every((word) => word.weight === 100 / 3 && word.keywords?.length === 0))
assert.equal(scoreCorrectness('Jinnah in 1947', words).score, 66.67)

console.log('questionDrafts checks passed')
