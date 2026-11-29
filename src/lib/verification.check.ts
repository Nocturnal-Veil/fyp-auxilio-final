// Self-check for the verdict rules: node --experimental-strip-types src/lib/verification.check.ts
import assert from 'node:assert/strict'
import { easierDifficulty, verifyAnswers } from './verification.ts'

const answer = (questionId: string, overallScore: number, extra: Partial<Parameters<typeof verifyAnswers>[0][number]> = {}) => ({
  questionId, parentQuestionId: null, answerText: 'short answer', correctnessScore: overallScore, overallScore, ...extra,
})

const { results, sessionScore } = verifyAnswers([
  answer('strong', 90),
  answer('knows', 30),
  answer('knows-fu', 80, { parentQuestionId: 'knows' }),
  answer('gap', 20),
  answer('gap-fu', 10, { parentQuestionId: 'gap' }),
  answer('bluff', 25, { answerText: 'word '.repeat(70), correctnessScore: 0 }),
  answer('bluff-fu', 20, { parentQuestionId: 'bluff' }),
  answer('unchecked', 40),
])
const byId = new Map(results.map((result) => [result.questionId, result]))

assert.equal(results.length, 5, 'follow-ups are not scored as separate questions')
assert.deepEqual(byId.get('strong'), { questionId: 'strong', verdict: null, recoveredScore: null })
assert.deepEqual(byId.get('knows'), { questionId: 'knows', verdict: 'knows_concept', recoveredScore: 86 })
assert.equal(byId.get('gap')?.verdict, 'gap_confirmed')
assert.equal(byId.get('bluff')?.verdict, 'unsupported')
assert.equal(byId.get('unchecked')?.verdict, 'not_verified')
assert.equal(sessionScore, (90 + 86 + 20 + 25 + 40) / 5)
assert.equal(verifyAnswers([answer('low', 30), answer('low-fu', 20, { parentQuestionId: 'low' })]).results[0].recoveredScore, null)
assert.equal(easierDifficulty('advanced'), 'intermediate')
assert.equal(easierDifficulty('intermediate'), 'beginner')
assert.equal(easierDifficulty('beginner'), 'beginner')
console.log('verification rules: ok')
