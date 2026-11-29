// Verification follow-up rules. Kept free of imports so verification.check.ts can run it directly in Node.

export const FOLLOW_UP_THRESHOLD = 50
export const MAX_FOLLOW_UPS = 3
export const RECOVERY_FACTOR = 0.7
// A first answer at least this long that still misses most required concepts reads as talking around the question.
const UNSUPPORTED_MIN_WORDS = 60

export type Verdict = 'knows_concept' | 'gap_confirmed' | 'unsupported' | 'not_verified'

export type VerifiableAnswer = {
  questionId: string
  parentQuestionId: string | null
  answerText: string
  correctnessScore: number
  overallScore: number
}

export type VerifiedAnswer = { questionId: string; verdict: Verdict | null; recoveredScore: number | null }

const round = (value: number) => Math.round(value * 100) / 100

export const easierDifficulty = (difficulty: string) => (difficulty === 'advanced' ? 'intermediate' : 'beginner')

export function verifyAnswers(answers: VerifiableAnswer[]): { results: VerifiedAnswer[]; sessionScore: number } {
  const followUpByParent = new Map(answers.filter((answer) => answer.parentQuestionId).map((answer) => [answer.parentQuestionId, answer]))
  const originals = answers.filter((answer) => !answer.parentQuestionId)

  const results = originals.map((answer): VerifiedAnswer => {
    if (answer.overallScore >= FOLLOW_UP_THRESHOLD) return { questionId: answer.questionId, verdict: null, recoveredScore: null }
    const followUp = followUpByParent.get(answer.questionId)
    if (!followUp) return { questionId: answer.questionId, verdict: 'not_verified', recoveredScore: null }
    if (followUp.overallScore >= FOLLOW_UP_THRESHOLD) {
      // Reward the follow-up on top of the original; capped because recovered_score is checked to be <= 100.
      return { questionId: answer.questionId, verdict: 'knows_concept', recoveredScore: round(Math.min(100, answer.overallScore + followUp.overallScore * RECOVERY_FACTOR)) }
    }
    const words = answer.answerText.trim().split(/\s+/).filter(Boolean).length
    const unsupported = words >= UNSUPPORTED_MIN_WORDS && answer.correctnessScore < FOLLOW_UP_THRESHOLD
    return { questionId: answer.questionId, verdict: unsupported ? 'unsupported' : 'gap_confirmed', recoveredScore: null }
  })

  const finalScores = originals.map((answer, index) => results[index].recoveredScore ?? answer.overallScore)
  const sessionScore = finalScores.length ? round(finalScores.reduce((sum, score) => sum + score, 0) / finalScores.length) : 0
  return { results, sessionScore }
}
