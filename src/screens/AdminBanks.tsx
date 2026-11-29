"use client"

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'
import { AdminPage, ConfirmModal, Notice, cardStyle, colors, formatDate } from '@/screens/AdminUi'

type Bank = { id: string; name: string; description: string | null; questionCount: number; difficulties: Record<string, number>; updatedAt: string; archived: boolean; usedInSessions: boolean }

export default function AdminBanks({ created }: { created?: string }) {
  const router = useRouter()
  const [banks, setBanks] = useState<Bank[] | null>(null)
  const [message, setMessage] = useState(created ? `"${created}" was saved.` : '')
  const [error, setError] = useState('')
  const [pendingDelete, setPendingDelete] = useState<Bank | null>(null)
  const [deleting, setDeleting] = useState(false)

  const load = useCallback(async () => {
    const response = await fetch('/api/admin/banks')
    const result = await response.json()
    if (response.ok) setBanks(result.banks)
    else setError(result.error ?? 'Could not load question banks.')
  }, [])

  useEffect(() => { void load() }, [load])

  const confirmDelete = async () => {
    if (!pendingDelete) return
    setDeleting(true); setError(''); setMessage('')
    const response = await fetch(`/api/admin/banks/${pendingDelete.id}`, { method: 'DELETE' })
    const result = await response.json()
    setDeleting(false)
    if (!response.ok) { setError(result.error ?? 'Could not delete the bank.'); setPendingDelete(null); return }
    setMessage(result.archived ? `"${pendingDelete.name}" was archived. Learners no longer see it, but their past results are kept.` : `"${pendingDelete.name}" was deleted.`)
    setPendingDelete(null)
    await load()
  }

  const iconButton = 'w-10 h-10 rounded-xl flex items-center justify-center text-lg transition-colors hover:bg-[#EFF0F4]'

  return <AdminPage title="Manage Question Banks" subtitle="Edit, extend, or remove the banks learners practise from."
    action={<Link href="/dashboard/admin/create" className="px-4 py-2.5 rounded-xl font-bold text-sm" style={{ background: colors.lime, color: colors.navy }}>+ New question bank</Link>}>
    <Notice message={message} tone="success" />
    <Notice message={error} />
    {!banks && !error && <Notice tone="muted" message="Loading question banks…" />}
    {banks?.length === 0 && <p className="text-sm" style={{ color: colors.muted }}>No question banks yet. <Link href="/dashboard/admin/create" className="underline" style={{ color: colors.blue }}>Create the first one.</Link></p>}
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
      {banks?.map((bank) => <article key={bank.id} className="rounded-2xl p-5 flex flex-col" style={{ ...cardStyle, opacity: bank.archived ? 0.75 : 1 }}>
        <div className="flex items-start justify-between gap-3">
          <h2 className="font-bold text-base leading-snug" style={{ color: colors.navy }}>{bank.name}</h2>
          {bank.archived && <span className="text-xs font-bold px-2 py-1 rounded-full whitespace-nowrap" style={{ background: colors.cloud, color: colors.muted }}>Archived</span>}
        </div>
        {bank.description && <p className="text-sm mt-1" style={{ color: colors.muted }}>{bank.description}</p>}
        <p className="text-sm mt-3" style={{ color: colors.navy }}><strong>{bank.questionCount}</strong> active question{bank.questionCount === 1 ? '' : 's'}</p>
        <div className="flex flex-wrap gap-1.5 mt-2">
          {Object.entries(bank.difficulties).filter(([, count]) => count > 0).map(([level, count]) => <span key={level} className="text-xs px-2 py-1 rounded-md capitalize" style={{ background: 'rgba(97,146,252,0.12)', color: colors.blue }}>{level} · {count}</span>)}
        </div>
        <p className="text-xs mt-3 mb-4" style={{ color: colors.muted }}>Updated {formatDate(bank.updatedAt)}</p>
        <div className="mt-auto flex justify-end gap-1 pt-3 border-t" style={{ borderColor: 'rgba(17,53,139,0.08)' }}>
          <button type="button" className={iconButton} title="Delete bank" aria-label={`Delete ${bank.name}`} onClick={() => setPendingDelete(bank)}>🗑️</button>
          <button type="button" className={iconButton} title="Edit questions" aria-label={`Edit ${bank.name}`} onClick={() => router.push(`/dashboard/admin/banks/${bank.id}`)}>✏️</button>
          <button type="button" className={iconButton} title="Add a question" aria-label={`Add a question to ${bank.name}`} onClick={() => router.push(`/dashboard/admin/banks/${bank.id}?add=1`)}>➕</button>
        </div>
      </article>)}
    </div>
    {pendingDelete && <ConfirmModal
      title={pendingDelete.usedInSessions ? 'Archive this question bank?' : 'Delete this question bank?'}
      body={pendingDelete.usedInSessions
        ? <>“{pendingDelete.name}” was used in past interviews, so it will be <strong>archived</strong>: learners can no longer practise it, but their past results and feedback stay intact.</>
        : <>“{pendingDelete.name}” and its {pendingDelete.questionCount} question{pendingDelete.questionCount === 1 ? '' : 's'} will be permanently deleted. This can’t be undone.</>}
      confirmLabel={pendingDelete.usedInSessions ? 'Archive bank' : 'Delete bank'}
      busy={deleting}
      onConfirm={confirmDelete}
      onCancel={() => setPendingDelete(null)} />}
  </AdminPage>
}
