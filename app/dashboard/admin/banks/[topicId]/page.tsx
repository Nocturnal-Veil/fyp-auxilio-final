import DashboardShell from '@/components/shared/DashboardShell'
import { requireAdminPage } from '@/lib/admin-page'
import AdminBankEditor from '@/screens/AdminBankEditor'

type Props = { params: Promise<{ topicId: string }>; searchParams: Promise<{ add?: string; question?: string }> }

export default async function AdminBankPage({ params, searchParams }: Props) {
  await requireAdminPage()
  const [{ topicId }, { add, question }] = await Promise.all([params, searchParams])
  return <DashboardShell mode="admin"><AdminBankEditor topicId={topicId} startAdding={add === '1'} openQuestionId={question} /></DashboardShell>
}
