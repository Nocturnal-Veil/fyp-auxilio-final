import { NextRequest, NextResponse } from 'next/server'
import { parseQuestionInput, questionsInUse } from '@/lib/adminData'
import { requireAdmin } from '@/lib/api-auth'
import { badRequest, routeError } from '@/lib/route-response'
import { createAdminClient } from '@/lib/supabase-admin'

type Context = { params: Promise<{ questionId: string }> }

// Body is either a full question edit, or { isActive } to restore/archive.
export async function PATCH(request: NextRequest, { params }: Context) {
  try {
    await requireAdmin()
    const { questionId } = await params
    const body = await request.json() as Record<string, unknown>
    let update: Record<string, unknown>
    if (typeof body.isActive === 'boolean') update = { is_active: body.isActive }
    else {
      const parsed = parseQuestionInput(body)
      if (!parsed.question) return badRequest(parsed.error)
      update = parsed.question
    }
    const { data, error } = await createAdminClient().from('questions').update(update).eq('id', questionId).select('id').maybeSingle()
    if (error) throw error
    if (!data) return NextResponse.json({ error: 'Question not found.' }, { status: 404 })
    return NextResponse.json({ updated: true })
  } catch (error) {
    return routeError(error)
  }
}

export async function DELETE(_request: NextRequest, { params }: Context) {
  try {
    await requireAdmin()
    const { questionId } = await params
    const admin = createAdminClient()
    const inUse = await questionsInUse(admin, [questionId])
    const { error } = inUse.size
      ? await admin.from('questions').update({ is_active: false }).eq('id', questionId)
      : await admin.from('questions').delete().eq('id', questionId)
    if (error) throw error
    return NextResponse.json({ archived: inUse.size > 0 })
  } catch (error) {
    return routeError(error)
  }
}
