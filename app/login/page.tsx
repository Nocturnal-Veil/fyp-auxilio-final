import AuthScreen from '@/screens/AuthScreen'
import { createClient } from '@/utils/supabase/server'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

export default async function LoginPage() {
  const supabase = createClient(await cookies())
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle()

    redirect(profile?.role === 'admin' ? '/dashboard/admin' : '/dashboard')
  }

  return <AuthScreen />
}
