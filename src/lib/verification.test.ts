import { describe, expect, it } from 'vitest'
import { easierDifficulty, verifyAnswers, type VerifiableAnswer } from './verification'

const answer = (questionId: string, overallScore: number, extra: Partial<VerifiableAnswer> = {}): VerifiableAnswer => ({
  questionId,
  parentQuestionId: null,
  answerText: 'short answer',
  correctnessScore: overallScore,
  overallScore,
  ...extra,
})

describe('verifyAnswers()', () => {
  it('gives no verdict to an answer scoring 50 or more', () => {
    expect(verifyAnswers([answer('q1', 80)]).results[0]).toEqual({ questionId: 'q1', verdict: null, recoveredScore: null })
  })
  it('marks a weak answer with a strong follow-up as knows_concept and adds 0.7 x follow-up', () => {
    const { results } = verifyAnswers([answer('q1', 30), answer('f1', 90, { parentQuestionId: 'q1' })])
    expect(results).toEqual([{ questionId: 'q1', verdict: 'knows_concept', recoveredScore: 93 }])
  })
  it('still rewards the follow-up when the original is higher than 0.7 x follow-up', () => {
    expect(verifyAnswers([answer('q1', 45), answer('f1', 60, { parentQuestionId: 'q1' })]).results[0].recoveredScore).toBe(87)
  })
  it('caps the recovered score at 100', () => {
    expect(verifyAnswers([answer('q1', 45), answer('f1', 100, { parentQuestionId: 'q1' })]).results[0].recoveredScore).toBe(100)
  })
  it('marks a weak answer with a weak follow-up as gap_confirmed', () => {
    expect(verifyAnswers([answer('q1', 20), answer('f1', 30, { parentQuestionId: 'q1' })]).results[0].verdict).toBe('gap_confirmed')
  })
  it('marks a long (60+ words) weak answer with a weak follow-up as unsupported', () => {
    const long = answer('q1', 20, { answerText: Array(60).fill('word').join(' ') })
    expect(verifyAnswers([long, answer('f1', 10, { parentQuestionId: 'q1' })]).results[0].verdict).toBe('unsupported')
  })
  it('marks a weak answer without a follow-up as not_verified', () => {
    expect(verifyAnswers([answer('q1', 10)]).results[0].verdict).toBe('not_verified')
  })
  it('averages original questions only, using recovered scores', () => {
    const { sessionScore } = verifyAnswers([answer('q1', 30), answer('q2', 80), answer('f1', 90, { parentQuestionId: 'q1' })])
    expect(sessionScore).toBe(86.5)
  })
  it('returns a session score of 0 for no answers', () => expect(verifyAnswers([]).sessionScore).toBe(0))
})

describe('easierDifficulty()', () => {
  it('advanced -> intermediate', () => expect(easierDifficulty('advanced')).toBe('intermediate'))
  it('intermediate -> beginner', () => expect(easierDifficulty('intermediate')).toBe('beginner'))
  it('beginner stays beginner', () => expect(easierDifficulty('beginner')).toBe('beginner'))
})
