import DashboardShell from '@/components/shared/DashboardShell'
import { requireAdminPage } from '@/lib/admin-page'
import AdminAnalytics from '@/screens/AdminAnalytics'

export default async function AdminAnalyticsPage() {
  await requireAdminPage()
  return <DashboardShell mode="admin"><AdminAnalytics /></DashboardShell>
}
