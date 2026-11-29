"use client"

import { ReactNode, useEffect } from 'react'
import { ConceptDraft, QuestionDraft, emptyConcept } from '@/lib/questionDrafts'

// Theme tokens from auxilio-ai-design.md; red is only for destructive confirms.
export const colors = { cloud: '#EFF0F4', blue: '#6192FC', navy: '#11358B', lime: '#C7EF66', muted: 'rgba(17,53,139,0.55)', danger: '#DC2626' }
export const inputStyle = { border: '1.5px solid rgba(97,146,252,0.28)', color: colors.navy, background: 'white' }
export const cardStyle = { background: 'white', boxShadow: '0 4px 20px rgba(17,53,139,0.07)' }
export const inputClass = 'w-full rounded-xl mt-2 px-4 py-3 outline-none text-sm'

export function AdminPage({ title, subtitle, action, children }: { title: string; subtitle: string; action?: ReactNode; children: ReactNode }) {
  return <div className="min-h-screen p-4 sm:p-8 md:p-12" style={{ background: colors.cloud }}>
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest" style={{ color: colors.blue }}>Admin workspace</p>
        <h1 className="text-3xl font-extrabold mt-1" style={{ color: colors.navy }}>{title}</h1>
        <p className="text-sm mt-2" style={{ color: colors.muted }}>{subtitle}</p>
      </div>
      {action}
    </div>
    {children}
  </div>
}

export function Notice({ message, tone = 'error' }: { message: string; tone?: 'error' | 'success' | 'muted' }) {
  if (!message) return null
  const color = tone === 'success' ? '#2f7d32' : tone === 'muted' ? colors.muted : '#b42318'
  return <p role={tone === 'error' ? 'alert' : 'status'} className="text-sm mb-4" style={{ color }}>{message}</p>
}

export function ConfirmModal({ title, body, confirmLabel, busy, onConfirm, onCancel }: { title: string; body: ReactNode; confirmLabel: string; busy?: boolean; onConfirm: () => void; onCancel: () => void }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape' && !busy) onCancel() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [busy, onCancel])
  return <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(17,53,139,0.35)' }} onClick={() => { if (!busy) onCancel() }}>
    <div role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" className="w-full max-w-md rounded-2xl p-6" style={cardStyle} onClick={(event) => event.stopPropagation()}>
      <h2 id="confirm-title" className="font-bold text-lg mb-3" style={{ color: colors.navy }}>{title}</h2>
      <div className="text-sm mb-6" style={{ color: colors.muted }}>{body}</div>
      <div className="flex justify-end gap-3">
        <button type="button" autoFocus disabled={busy} onClick={onCancel} className="px-4 py-2.5 rounded-xl font-bold text-sm" style={{ background: colors.cloud, color: colors.navy }}>Cancel</button>
        <button type="button" disabled={busy} onClick={onConfirm} className="px-4 py-2.5 rounded-xl font-bold text-sm text-white disabled:opacity-60" style={{ background: colors.danger }}>{busy ? 'Working…' : confirmLabel}</button>
      </div>
    </div>
  </div>
}

export function QuestionFields({ value, onChange, idPrefix }: { value: QuestionDraft; onChange: (value: QuestionDraft) => void; idPrefix: string }) {
  const setConcept = (index: number, patch: Partial<ConceptDraft>) => onChange({ ...value, concepts: value.concepts.map((concept, i) => (i === index ? { ...concept, ...patch } : concept)) })
  const label = 'text-sm font-semibold block mb-4'
  const wordCount = value.concepts.filter((concept) => concept.name.trim()).length
  const wordPoints = wordCount ? Math.round((100 / wordCount) * 100) / 100 : 100
  return <div>
    <label className={label} style={{ color: colors.navy }}>Difficulty
      <select value={value.difficulty} onChange={(event) => onChange({ ...value, difficulty: event.target.value })} className={inputClass} style={inputStyle}>
        <option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option>
      </select>
    </label>
    <label className={label} style={{ color: colors.navy }}>Question
      <textarea required value={value.prompt} onChange={(event) => onChange({ ...value, prompt: event.target.value })} rows={3} placeholder="Ask a focused interview question…" className={`${inputClass} resize-y`} style={inputStyle} />
    </label>
    <label className={label} style={{ color: colors.navy }}>Reference answer <span className="font-normal" style={{ color: colors.muted }}>(never shown to learners)</span>
      <textarea required value={value.referenceAnswer} onChange={(event) => onChange({ ...value, referenceAnswer: event.target.value })} rows={4} placeholder="Describe an excellent answer for the evaluator…" className={`${inputClass} resize-y`} style={inputStyle} />
    </label>
    <fieldset className="rounded-2xl p-4" style={{ background: colors.cloud }}>
      <legend className="sr-only">Correct words</legend>
      <p className="font-bold text-sm mb-1" style={{ color: colors.navy }}>Correct words</p>
      <p className="text-xs mb-3" style={{ color: colors.muted }}>Add the key words or short phrases from the reference answer. Each is worth {wordPoints} of 100 correctness points. Correctness is 50% of the answer score; semantic quality is the other 50%.</p>
      <div className="space-y-2">
        {value.concepts.map((concept, index) => <div key={index} className="grid grid-cols-[1fr_auto] gap-2">
          <input aria-label={`Correct word ${index + 1}`} id={`${idPrefix}-concept-${index}`} value={concept.name} onChange={(event) => setConcept(index, { name: event.target.value })} placeholder="Correct word or phrase" className="rounded-xl px-3 py-2.5 outline-none text-sm min-w-0" style={inputStyle} />
          <button type="button" aria-label={`Remove correct word ${index + 1}`} title="Remove word" onClick={() => onChange({ ...value, concepts: value.concepts.filter((_, i) => i !== index) })} className="rounded-xl px-3 font-bold" style={{ background: 'white', color: colors.navy }}>×</button>
        </div>)}
      </div>
      <button type="button" onClick={() => onChange({ ...value, concepts: [...value.concepts, emptyConcept()] })} className="mt-3 rounded-xl px-4 py-2 font-bold text-sm text-white" style={{ background: colors.blue }}>+ Add word</button>
    </fieldset>
  </div>
}

export function formatDate(value: string | null) {
  return value ? new Date(value).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '—'
}
