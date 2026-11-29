import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { createClient } from '@/utils/supabase/server'
import ProfileScreen from '@/screens/ProfileScreen'

export default async function OnboardingPage() {
  const supabase = createClient(await cookies())
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')
  const { data: profile } = await supabase.from('profiles').select('full_name, target_role, experience_level, professional_status, profession, interests').eq('id', user.id).maybeSingle()
  return <ProfileScreen initialProfile={{
    full_name: profile?.full_name ?? user.user_metadata?.full_name ?? '',
    target_role: profile?.target_role ?? '',
    experience_level: profile?.experience_level ?? '',
    professional_status: profile?.professional_status ?? '',
    profession: profile?.profession ?? '',
    interests: profile?.interests ?? [],
  }} onboarding />
}
