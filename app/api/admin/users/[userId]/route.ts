import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/api-auth'
import { badRequest, routeError } from '@/lib/route-response'
import { createAdminClient } from '@/lib/supabase-admin'

type Context = { params: Promise<{ userId: string }> }

// Promote or demote. Roles change only here, through the service role (see 008_lock_profile_role.sql).
export async function PATCH(request: NextRequest, { params }: Context) {
  try {
    const user = await requireAdmin()
    const { userId } = await params
    const body = await request.json() as Record<string, unknown>
    if (body.role !== 'admin' && body.role !== 'user') return badRequest('Role must be admin or user.')
    if (userId === user.id) return badRequest('You cannot change your own role.')
    const { data, error } = await createAdminClient().from('profiles').update({ role: body.role }).eq('id', userId).select('id').maybeSingle()
    if (error) throw error
    if (!data) return NextResponse.json({ error: 'User not found.' }, { status: 404 })
    return NextResponse.json({ updated: true })
  } catch (error) {
    return routeError(error)
  }
}
