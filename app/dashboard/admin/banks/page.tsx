import DashboardShell from '@/components/shared/DashboardShell'
import { requireAdminPage } from '@/lib/admin-page'
import AdminBanks from '@/screens/AdminBanks'

export default async function AdminBanksPage({ searchParams }: { searchParams: Promise<{ created?: string }> }) {
  await requireAdminPage()
  const { created } = await searchParams
  return <DashboardShell mode="admin"><AdminBanks created={created} /></DashboardShell>
}
