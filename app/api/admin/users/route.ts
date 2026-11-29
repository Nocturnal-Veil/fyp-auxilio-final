import { NextRequest, NextResponse } from 'next/server'
import { deleteUserAccount, loadUserActivity } from '@/lib/adminData'
import { requireAdmin } from '@/lib/api-auth'
import { badRequest, routeError } from '@/lib/route-response'
import { createAdminClient } from '@/lib/supabase-admin'

export async function GET() {
  try {
    const user = await requireAdmin()
    const users = await loadUserActivity(createAdminClient())
    users.sort((a, b) => b.lastActive.localeCompare(a.lastActive))
    return NextResponse.json({ users, currentUserId: user.id })
  } catch (error) {
    return routeError(error)
  }
}

// Body { userIds: string[] }; one id for a row delete, many for "Delete inactive".
export async function DELETE(request: NextRequest) {
  try {
    const user = await requireAdmin()
    const body = await request.json() as Record<string, unknown>
    const userIds = Array.isArray(body.userIds) ? body.userIds.filter((id): id is string => typeof id === 'string') : []
    if (!userIds.length) return badRequest('Choose at least one user.')
    if (userIds.includes(user.id)) return badRequest('You cannot delete your own account.')

    const admin = createAdminClient()
    const deleted: string[] = []
    for (const userId of userIds) {
      try {
        await deleteUserAccount(admin, userId)
        deleted.push(userId)
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unexpected error.'
        return NextResponse.json({ error: `Deleted ${deleted.length} of ${userIds.length} users, then failed: ${message}`, deleted }, { status: 500 })
      }
    }
    return NextResponse.json({ deleted })
  } catch (error) {
    return routeError(error)
  }
}
