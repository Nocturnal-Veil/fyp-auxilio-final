import DashboardShell from '@/components/shared/DashboardShell'
import { requireAdminPage } from '@/lib/admin-page'
import AdminUsers from '@/screens/AdminUsers'

export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<{ filter?: string }> }) {
  await requireAdminPage()
  const { filter } = await searchParams
  return <DashboardShell mode="admin"><AdminUsers initialFilter={filter} /></DashboardShell>
}
