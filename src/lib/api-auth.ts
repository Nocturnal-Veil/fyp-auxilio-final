import { cookies } from 'next/headers'
import { createClient } from '@/utils/supabase/server'

export async function requireUser() {
  const supabase = createClient(await cookies())
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) throw new Error('UNAUTHENTICATED')
  return user
}

export async function requireAdmin() {
  const user = await requireUser()
  const supabase = createClient(await cookies())
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle()

  if (profile?.role !== 'admin') throw new Error('FORBIDDEN')
  return user
}
