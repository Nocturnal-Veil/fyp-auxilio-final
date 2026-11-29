"use client"

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { AdminPage, Notice, cardStyle, colors, formatDate } from '@/screens/AdminUi'

type Stats = {
  adminName: string; totalUsers: number; activeUsers: number; inactiveUsers: number; questionBanks: number; totalQuestions: number
  completedThisWeek: number; averageScore: number | null; failedDocuments: number; fallbackSessions: number
  recentSessions: Array<{ id: string; user: string; bank: string; status: string; score: number | null; startedAt: string }>
}

export default function AdminHome() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [message, setMessage] = useState('')

  useEffect(() => {
    void (async () => {
      const response = await fetch('/api/admin/stats')
      const result = await response.json()
      if (response.ok) setStats(result)
      else setMessage(result.error ?? 'Unable to load system data.')
    })()
  }, [])

  const today = new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })
  const tiles = stats ? [
    { label: 'Total users', value: stats.totalUsers },
    { label: 'Active users (30 days)', value: stats.activeUsers },
    { label: 'Question banks', value: stats.questionBanks },
    { label: 'Questions', value: stats.totalQuestions },
    { label: 'Interviews completed this week', value: stats.completedThisWeek },
    { label: 'Average session score', value: stats.averageScore === null ? '—' : `${stats.averageScore}%` },
  ] : []
  const attention = stats ? [
    { count: stats.inactiveUsers, text: 'users inactive for 60+ days', href: '/dashboard/admin/users?filter=inactive' },
    { count: stats.failedDocuments, text: 'PDF uploads failed to process' },
    { count: stats.fallbackSessions, text: 'sessions scored without AI feedback (fallback)' },
  ].filter((item) => item.count > 0) : []

  return <AdminPage
    title={stats ? `Welcome back, ${stats.adminName.split(' ')[0]}` : 'Dashboard'}
    subtitle={today}
    action={<div className="flex gap-3">
      <Link href="/dashboard/admin/create" className="px-4 py-2.5 rounded-xl font-bold text-sm" style={{ background: colors.lime, color: colors.navy }}>+ New question bank</Link>
      <Link href="/dashboard/admin/banks" className="px-4 py-2.5 rounded-xl font-bold text-sm text-white" style={{ background: colors.blue }}>Manage banks</Link>
    </div>}>
    <Notice message={message} />
    {!stats && !message && <Notice tone="muted" message="Loading system overview…" />}
    {stats && <>
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-7">
        {tiles.map((tile, index) => <div key={tile.label} className="rounded-2xl p-5 sm:p-6" style={index === 0 ? { background: colors.navy } : cardStyle}>
          <p className="text-3xl sm:text-4xl font-extrabold" style={{ color: index === 0 ? colors.lime : colors.navy }}>{tile.value}</p>
          <p className="text-sm mt-2" style={{ color: index === 0 ? 'rgba(239,240,244,0.75)' : colors.muted }}>{tile.label}</p>
        </div>)}
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
        <section className="xl:col-span-2 rounded-2xl p-6" style={cardStyle}>
          <h2 className="font-bold text-lg mb-4" style={{ color: colors.navy }}>Needs attention</h2>
          {attention.length === 0
            ? <p className="text-sm" style={{ color: colors.muted }}>Nothing needs your attention right now.</p>
            : <ul className="space-y-3">{attention.map((item) => <li key={item.text} className="flex items-center gap-3 text-sm" style={{ color: colors.navy }}>
              <span className="min-w-9 text-center px-2 py-1 rounded-lg font-bold" style={{ background: 'rgba(199,239,102,0.45)' }}>{item.count}</span>
              {item.href ? <Link href={item.href} className="underline" style={{ color: colors.blue }}>{item.text}</Link> : <span>{item.text}</span>}
            </li>)}</ul>}
        </section>
        <section className="xl:col-span-3 rounded-2xl p-6" style={cardStyle}>
          <h2 className="font-bold text-lg mb-4" style={{ color: colors.navy }}>Recent sessions</h2>
          {stats.recentSessions.length === 0
            ? <p className="text-sm" style={{ color: colors.muted }}>No interviews yet.</p>
            : <ul className="divide-y" style={{ borderColor: 'rgba(17,53,139,0.08)' }}>{stats.recentSessions.map((session) => <li key={session.id} className="py-3 flex items-center justify-between gap-4 text-sm">
              <div className="min-w-0">
                <p className="font-semibold truncate" style={{ color: colors.navy }}>{session.user}</p>
                <p className="truncate" style={{ color: colors.muted }}>{session.bank} · {formatDate(session.startedAt)}</p>
              </div>
              <span className="font-bold whitespace-nowrap" style={{ color: colors.navy }}>{session.status === 'completed' && session.score !== null ? `${Math.round(session.score)}%` : session.status.replace('_', ' ')}</span>
            </li>)}</ul>}
        </section>
      </div>
    </>}
  </AdminPage>
}
