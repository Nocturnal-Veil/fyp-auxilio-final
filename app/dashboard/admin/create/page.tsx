import DashboardShell from '@/components/shared/DashboardShell'
import { requireAdminPage } from '@/lib/admin-page'
import AdminCreateBank from '@/screens/AdminCreateBank'

export default async function AdminCreatePage() {
  await requireAdminPage()
  return <DashboardShell mode="admin"><AdminCreateBank /></DashboardShell>
}
