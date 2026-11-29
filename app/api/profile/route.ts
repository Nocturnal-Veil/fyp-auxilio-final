import { NextResponse } from 'next/server'
import { requireUser } from '@/lib/api-auth'
import { routeError, badRequest } from '@/lib/route-response'
import { createClient } from '@/utils/supabase/server'
import { cookies } from 'next/headers'

const experienceLevels = ['student', 'entry', 'mid', 'senior', 'lead']
const professionalStatuses = ['student', 'working-professional', 'career-switcher', 'job-seeker', 'other']

export async function GET() {
  try {
    const user = await requireUser()
    const supabase = createClient(await cookies())
    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, target_role, experience_level, professional_status, profession, interests, onboarding_completed')
      .eq('id', user.id)
      .maybeSingle()

    if (error) throw error
    return NextResponse.json({ profile: data })
  } catch (error) {
    return routeError(error)
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireUser()
    const body = await request.json()
    const supabase = createClient(await cookies())
    if (body.skip === true) {
      const { error } = await supabase.from('profiles').update({ onboarding_completed: true }).eq('id', user.id)
      if (error) throw error
      return NextResponse.json({ profile: null })
    }

    const fullName = typeof body.full_name === 'string' ? body.full_name.trim() : ''
    const targetRole = typeof body.target_role === 'string' ? body.target_role.trim() : ''
    const experienceLevel = typeof body.experience_level === 'string' ? body.experience_level : ''
    const professionalStatus = typeof body.professional_status === 'string' ? body.professional_status : ''
    const profession = typeof body.profession === 'string' ? body.profession.trim() : ''
    const interests = Array.isArray(body.interests)
      ? body.interests.filter((interest: unknown): interest is string => typeof interest === 'string').slice(0, 20)
      : []

    const hasDetails = Boolean(
      fullName || targetRole || experienceLevel || professionalStatus || profession || interests.length,
    )
    if (!hasDetails) return badRequest('Add at least one profile detail or skip onboarding.')
    if (experienceLevel && !experienceLevels.includes(experienceLevel)) return badRequest('Choose a valid experience level.')
    if (professionalStatus && !professionalStatuses.includes(professionalStatus)) return badRequest('Choose a valid professional status.')

    const { data, error } = await supabase
      .from('profiles')
      .update({
        full_name: fullName,
        target_role: targetRole,
        experience_level: experienceLevel || null,
        professional_status: professionalStatus || null,
        profession: profession || null,
        interests,
        onboarding_completed: true,
      })
      .eq('id', user.id)
      .select('id, full_name, target_role, experience_level, professional_status, profession, interests, onboarding_completed')
      .single()

    if (error) throw error
    return NextResponse.json({ profile: data })
  } catch (error) {
    return routeError(error)
  }
}
