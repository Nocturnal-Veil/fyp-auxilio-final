import { NextResponse } from 'next/server'
import { loadBanks, loadUserActivity } from '@/lib/adminData'
import { requireAdmin } from '@/lib/api-auth'
import { routeError } from '@/lib/route-response'
import { createAdminClient } from '@/lib/supabase-admin'

export async function GET() {
  try {
    const user = await requireAdmin()
    const admin = createAdminClient()
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
    const [users, banks, profile, completedWeek, scores, failedDocuments, fallbackSessions, recent] = await Promise.all([
      loadUserActivity(admin),
      loadBanks(admin),
      admin.from('profiles').select('full_name').eq('id', user.id).maybeSingle(),
      admin.from('interview_sessions').select('id', { count: 'exact', head: true }).eq('status', 'completed').gte('completed_at', weekAgo),
      admin.from('interview_sessions').select('overall_score').eq('status', 'completed').not('overall_score', 'is', null),
      admin.from('documents').select('id', { count: 'exact', head: true }).eq('status', 'failed'),
      admin.from('interview_sessions').select('id', { count: 'exact', head: true }).eq('llm_status', 'fallback'),
      admin.from('interview_sessions').select('id, user_id, status, overall_score, started_at, topics(name)').order('started_at', { ascending: false }).limit(5),
    ])
    for (const result of [profile, completedWeek, scores, failedDocuments, fallbackSessions, recent]) if (result.error) throw result.error

    const scoreValues = (scores.data ?? []).map((session) => Number(session.overall_score))
    const userById = new Map(users.map((entry) => [entry.id, entry]))
    const liveBanks = banks.filter((bank) => !bank.archived)
    return NextResponse.json({
      adminName: profile.data?.full_name || user.email || 'Admin',
      totalUsers: users.length,
      activeUsers: users.filter((entry) => entry.active).length,
      inactiveUsers: users.filter((entry) => entry.inactive && entry.role !== 'admin').length,
      questionBanks: liveBanks.length,
      totalQuestions: liveBanks.reduce((sum, bank) => sum + bank.questionCount, 0),
      completedThisWeek: completedWeek.count ?? 0,
      averageScore: scoreValues.length ? Math.round(scoreValues.reduce((sum, value) => sum + value, 0) / scoreValues.length) : null,
      failedDocuments: failedDocuments.count ?? 0,
      fallbackSessions: fallbackSessions.count ?? 0,
      recentSessions: (recent.data ?? []).map((session) => {
        const owner = userById.get(session.user_id)
        const topic = session.topics as unknown as { name: string } | null
        return { id: session.id, user: owner?.name || owner?.email || 'Deleted user', bank: topic?.name ?? '', status: session.status, score: session.overall_score, startedAt: session.started_at }
      }),
    })
  } catch (error) {
    return routeError(error)
  }
}
