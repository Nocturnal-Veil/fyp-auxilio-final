import DashboardShell from '@/components/shared/DashboardShell'
import { requireAdminPage } from '@/lib/admin-page'
import AdminHome from '@/screens/AdminHome'

export default async function AdminPage() {
  await requireAdminPage()
  return <DashboardShell mode="admin"><AdminHome /></DashboardShell>
}
