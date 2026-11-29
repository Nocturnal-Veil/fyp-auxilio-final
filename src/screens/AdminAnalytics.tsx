"use client"

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { AdminPage, Notice, cardStyle, colors } from '@/screens/AdminUi'

type Row = { id: string; topicId: string; bank: string; prompt: string; difficulty: string; attempts: number; averageScore: number; mostMissed: Array<{ name: string; count: number }> }

export default function AdminAnalytics() {
  const [rows, setRows] = useState<Row[] | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    void (async () => {
      const response = await fetch('/api/admin/analytics')
      const result = await response.json()
      if (response.ok) setRows(result.questions)
      else setError(result.error ?? 'Could not load analytics.')
    })()
  }, [])

  return <AdminPage title="Question Analytics" subtitle="The questions learners score lowest on. Low scores often mean an unclear question or a too-narrow keyword list.">
    <Notice message={error} />
    {!rows && !error && <Notice tone="muted" message="Loading analytics…" />}
    {rows?.length === 0 && <p className="text-sm" style={{ color: colors.muted }}>No answers to question-bank questions yet.</p>}
    <div className="space-y-3 max-w-5xl">
      {rows?.map((row) => <article key={row.id} className="rounded-2xl p-5 flex flex-col sm:flex-row gap-4" style={cardStyle}>
        <div className="sm:w-24 shrink-0">
          <p className="text-3xl font-extrabold" style={{ color: row.averageScore < 50 ? colors.danger : colors.navy }}>{row.averageScore}%</p>
          <p className="text-xs" style={{ color: colors.muted }}>{row.attempts} attempt{row.attempts === 1 ? '' : 's'}</p>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs mb-1" style={{ color: colors.blue }}>{row.bank} · <span className="capitalize">{row.difficulty}</span></p>
          <p className="font-semibold text-sm leading-relaxed" style={{ color: colors.navy }}>{row.prompt}</p>
          {row.mostMissed.length > 0 && <p className="text-xs mt-2" style={{ color: colors.muted }}>Most missed: {row.mostMissed.map((concept) => `${concept.name} (${concept.count}×)`).join(', ')}</p>}
        </div>
        <Link href={`/dashboard/admin/banks/${row.topicId}?question=${row.id}`} className="self-start px-4 py-2 rounded-xl font-bold text-sm whitespace-nowrap" style={{ background: colors.lime, color: colors.navy }}>Edit question</Link>
      </article>)}
    </div>
  </AdminPage>
}
