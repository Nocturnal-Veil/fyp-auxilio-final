import HomeScreen from '@/screens/HomeScreen'
import DashboardShell from '@/components/shared/DashboardShell'
import { cookies } from 'next/headers'
import { createClient } from '@/utils/supabase/server'

export default async function DashboardPage() {
  const supabase = createClient(await cookies())
  const { data: { user } } = await supabase.auth.getUser()
  const username = user?.user_metadata?.full_name?.trim() || user?.email?.split('@')[0] || 'there'
  return <DashboardShell mode="user"><HomeScreen username={username} /></DashboardShell>
}