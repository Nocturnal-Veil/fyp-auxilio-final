"use client"

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'

type DocumentItem = {
  id: string
  original_name: string
  file_size: number
  page_count: number | null
  status: 'processing' | 'ready' | 'failed'
  error_message?: string | null
}

export default function ContentScreen() {
  const router = useRouter()
  const inputRef = useRef<HTMLInputElement>(null)

  const [documents, setDocuments] = useState<DocumentItem[]>([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const loadDocuments = async () => {
    const response = await fetch('/api/documents')
    const result = await response.json()
    if (response.ok) setDocuments(result.documents ?? [])
    else setError(result.error ?? 'Could not load your documents.')
  }

  useEffect(() => { void loadDocuments() }, [])

  const upload = async (file: File) => {
    setError('')
    if (file.type !== 'application/pdf') { setError('Only PDF files are accepted.'); return }
    // Mirrors MAX_DOCUMENT_SIZE in src/lib/documents.ts (server-only module).
    if (file.size > 10 * 1024 * 1024) { setError('PDF files must be between 1 byte and 10 MB.'); return }
    setBusy(true)
    const form = new FormData()
    form.append('file', file)
    const response = await fetch('/api/documents', { method: 'POST', body: form })
    const result = await response.json()
    setBusy(false)
    if (!response.ok) { setError(result.error ?? 'Upload failed.'); return }
    setDocuments((current) => [result.document, ...current])
  }

  const generate = async (document: DocumentItem) => {
    setError('')
    setBusy(true)
    const response = await fetch(`/api/documents/${document.id}/questions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ count: 8, difficulty: 'mixed' }),
    })
    const result = await response.json()
    if (!response.ok) { setBusy(false); setError(result.error ?? 'Question generation failed.'); return }
    const sessionResponse = await fetch('/api/sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topicId: result.topicId, documentId: document.id, questionIds: result.questions.map((question: { id: string }) => question.id) }),
    })
    const sessionResult = await sessionResponse.json()
    setBusy(false)
    if (!sessionResponse.ok) { setError(sessionResult.error ?? 'Could not start the interview.'); return }
    router.push(`/dashboard/interview-content?session=${sessionResult.session.id}`)
  }

  const remove = async (document: DocumentItem) => {
    if (!window.confirm(`Delete "${document.original_name}" and its generated questions?`)) return
    setError('')
    setBusy(true)
    const response = await fetch(`/api/documents/${document.id}`, { method: 'DELETE' })
    const result = await response.json()
    setBusy(false)
    if (!response.ok) {
      setError(result.error ?? 'Could not delete the document.')
      return
    }
    setDocuments((current) => current.filter((item) => item.id !== document.id))
  }

  return (
    <div className="min-h-screen p-8 md:p-12" style={{ background: '#EFF0F4' }}>
      <div className="flex items-center justify-between mb-10">
        <div>
          <h1 className="text-3xl font-extrabold" style={{ color: '#11358B' }}>Your Study Materials</h1>
          <p className="text-sm mt-1" style={{ color: 'rgba(17,53,139,0.5)' }}>{documents.length} documents · RAG knowledge graph active</p>
        </div>
        <label className="px-5 py-2.5 rounded-xl font-bold text-sm cursor-pointer" style={{ background: '#C7EF66', color: '#11358B' }}>
          {busy ? 'Processing…' : 'Upload PDF'}
          <input ref={inputRef} type="file" accept="application/pdf,.pdf" className="hidden" disabled={busy} onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) void upload(file)
            event.target.value = ''
          }} />
        </label>
      </div>

      {error && <p className="mb-6 rounded-xl p-4 text-sm" style={{ background: '#fff1f0', color: '#b42318' }}>{error}</p>}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {documents.map((document) => (
          <div key={document.id} className="rounded-3xl p-6 flex flex-col transition-transform hover:-translate-y-1" style={{ background: '#11358B', boxShadow: '0 8px 28px rgba(17,53,139,0.16)' }}>
            <div className="flex items-start justify-between mb-6">
              <div className="w-11 h-11 rounded-2xl flex items-center justify-center text-sm font-bold" style={{ background: '#6192FC', color: 'white' }}>PDF</div>
              <span className="text-xs font-bold uppercase" style={{ color: document.status === 'ready' ? '#C7EF66' : document.status === 'failed' ? '#ff9b91' : '#D7E6FF' }}>{document.status}</span>
            </div>
            <h3 className="text-xl font-bold leading-snug break-words" style={{ color: '#EFF0F4' }}>{document.original_name}</h3>
            <p className="text-sm mt-3 flex-1" style={{ color: 'rgba(239,240,244,0.72)' }}>
              {document.page_count ? `${document.page_count} pages · ` : ''}{(document.file_size / 1024 / 1024).toFixed(1)} MB
            </p>
            {document.status === 'failed' && <p className="text-xs mt-3" style={{ color: '#ff9b91' }}>{document.error_message ?? 'Processing failed.'}</p>}
            <div className="flex gap-2 mt-7">
              <button disabled={busy || document.status !== 'ready'} onClick={() => void generate(document)} className="flex-1 text-center py-3 rounded-xl font-bold text-sm disabled:opacity-50" style={{ background: '#C7EF66', color: '#11358B' }}>
                Generate interview
              </button>
              <button disabled={busy} onClick={() => void remove(document)} aria-label="Delete PDF and questions" title="Delete PDF and questions" className="w-11 shrink-0 flex items-center justify-center rounded-xl disabled:opacity-50" style={{ color: '#ff9b91', background: 'rgba(255,155,145,0.12)' }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6" /></svg>
              </button>
            </div>
          </div>
        ))}
      </div>
      {!documents.length && <button onClick={() => inputRef.current?.click()} className="w-full rounded-3xl py-14 mt-8" style={{ border: '2px dashed rgba(97,146,252,0.5)', color: '#11358B' }}>Drop a PDF here or click to browse</button>}
    </div>
  )
}
