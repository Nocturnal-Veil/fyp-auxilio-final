import { createClient } from '@/utils/supabase/server'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

// Keep role resolution on the server. The browser never decides whether a user
// may access the admin dashboard.
export default async function AuthRedirectPage() {
  const supabase = createClient(await cookies())
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role, onboarding_completed')
    .eq('id', user.id)
    .maybeSingle()

  if (profile?.role !== 'admin' && !profile?.onboarding_completed) {
    redirect('/onboarding')
  }
  redirect(profile?.role === 'admin' ? '/dashboard/admin' : '/dashboard')
}
