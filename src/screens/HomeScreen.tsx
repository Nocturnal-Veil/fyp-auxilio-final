"use client"

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

type Session = { id: string; topicName: string; document_id: string | null; status: string; overall_score: number | null; started_at: string; questionCount: number }

export default function HomeScreen({ username = 'there' }: { username?: string }) {
  const router = useRouter()
  const [sessions, setSessions] = useState<Session[]>([])
  const [message, setMessage] = useState('')

  useEffect(() => {
    void (async () => {
      const response = await fetch('/api/sessions')
      const result = await response.json()
      if (response.ok) setSessions(result.sessions ?? [])
      else setMessage(result.error ?? 'Could not load your sessions.')
    })()
  }, [])

  const removeSession = async (sessionId: string) => {
    if (!window.confirm('Delete this unfinished session? Your answers so far will be lost.')) return
    const response = await fetch(`/api/sessions/${sessionId}`, { method: 'DELETE' })
    const result = await response.json()
    if (!response.ok) { setMessage(result.error ?? 'Could not delete the session.'); return }
    setSessions((current) => current.filter((session) => session.id !== sessionId))
  }

  const attempted = sessions.filter((session) => session.status === 'completed')
  const resumable = sessions.filter((session) => session.status !== 'completed')

  return <div className="min-h-screen p-8 md:p-12" style={{ background: '#EFF0F4' }}>
    <div className="max-w-5xl mx-auto">
      <div className="mb-10"><p className="text-sm font-semibold uppercase tracking-widest" style={{ color: '#6192FC' }}>Practice studio</p><h1 className="text-4xl font-extrabold mt-2" style={{ color: '#11358B' }}>Welcome {username}</h1><p className="text-base mt-2" style={{ color: 'rgba(17,53,139,0.55)' }}>Choose how you want to prepare today.</p></div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Link href="/dashboard/interview-curated" className="rounded-3xl p-6 min-h-64 flex flex-col transition-transform hover:-translate-y-1" style={{ background: '#11358B', boxShadow: '0 8px 28px rgba(17,53,139,0.16)' }}><div className="w-11 h-11 rounded-2xl flex items-center justify-center mb-6 text-xl" style={{ background: '#6192FC', color: 'white' }}>✦</div><h2 className="text-xl font-bold" style={{ color: '#EFF0F4' }}>Curated Practice</h2><p className="text-sm mt-3 flex-1" style={{ color: 'rgba(239,240,244,0.72)' }}>Pick a question bank, choose the difficulty and number of questions, then answer and get scored feedback.</p><span className="w-full text-center mt-7 py-3 rounded-xl font-bold text-sm" style={{ background: '#C7EF66', color: '#11358B' }}>Choose a question bank</span></Link>
        <Link href="/dashboard/content" className="rounded-3xl p-6 min-h-64 flex flex-col transition-transform hover:-translate-y-1" style={{ background: '#11358B', boxShadow: '0 8px 28px rgba(17,53,139,0.16)' }}><div className="w-11 h-11 rounded-2xl flex items-center justify-center mb-6 text-xl" style={{ background: '#6192FC', color: 'white' }}>✦</div><h2 className="text-xl font-bold" style={{ color: '#EFF0F4' }}>Your Content Interview</h2><p className="text-sm mt-3 flex-1" style={{ color: 'rgba(239,240,244,0.72)' }}>Upload your own notes,study materials or documents and practice questions generated from them.</p><span className="w-full text-center mt-7 py-3 rounded-xl font-bold text-sm" style={{ background: '#C7EF66', color: '#11358B' }}>Upload materials</span></Link>
      </div>
      {message && <p className="mt-8 text-sm" style={{ color: '#b42318' }}>{message}</p>}
      <SessionList title="Sessions attempted" sessions={attempted} empty="Complete an interview to see it here." />
      <SessionList title="Sessions to resume" sessions={resumable} empty="You have no unfinished sessions." resume onDelete={removeSession} />
    </div>
  </div>
}

function SessionList({ title, sessions, empty, resume = false, onDelete }: { title: string; sessions: Session[]; empty: string; resume?: boolean; onDelete?: (sessionId: string) => Promise<void> }) {
  const router = useRouter()
  return <section className="mt-10 max-w-5xl"><h2 className="text-lg font-extrabold" style={{ color: '#11358B' }}>{title}</h2><div className="mt-4 space-y-3">
    {sessions.slice(0, 4).map((session) => <div key={session.id} onClick={() => router.push(resume ? `/dashboard/interview-${session.document_id 
      ? 'content' : 'curated'}?session=${session.id}` : `/dashboard/feedback?session=${session.id}`)} 
      onKeyDown={(event) => { if (event.key === 'Enter') 
      router.push(resume ? `/dashboard/interview-${session.document_id ? 'content' : 'curated'}?session=${session.id}` : `/dashboard/feedback?session=${session.id}`)
       }} role="button" tabIndex={0} className="w-full rounded-2xl p-4 flex items-center justify-between text-left cursor-pointer" 
       style={{ background: '#D7E6FF', border: '1px solid rgba(17,53,139,0.08)' }}>
        <div><p className="font-bold" style={{ color: '#11358B' }}>{session.topicName}</p>
        <p className="text-xs mt-1" style={{ color: 'rgba(17,53,139,0.5)' }}>{new Date(session.started_at).toLocaleDateString()} · {session.questionCount} questions</p>
        </div><div className="flex items-center gap-4"><span className="text-sm font-bold" style={{ color: resume ? '#11358B' : '#6192FC', background: resume ? 'rgba(199,239,102,0.65)' : 'transparent', padding: resume ? '8px 12px' : undefined, borderRadius: resume ? '8px' : undefined }}>{resume ? 'Resume' : `${Math.round(Number(session.overall_score ?? 0))}%`}</span>{resume && onDelete && <button type="button" onClick={(event) => { event.stopPropagation(); void onDelete(session.id) }} aria-label="Delete session" title="Delete session" className="w-9 h-9 flex items-center justify-center rounded-lg" style={{ color: '#b42318', background: 'rgba(180,35,24,0.08)' }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6" /></svg></button>}</div></div>)}
    {!sessions.length && <p className="rounded-2xl p-5 bg-white text-sm" style={{ color: 'rgba(17,53,139,0.55)' }}>{empty}</p>}
  </div></section>
}
