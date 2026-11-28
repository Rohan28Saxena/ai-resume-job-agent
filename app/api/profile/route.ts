import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { sanitizeForPostgres } from '@/lib/resume/parser'

// GET: Fetch current user's profile and onboarding status
export async function GET() {
  try {
    const supabase = await createClient()

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data: profile, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Check count of uploaded resumes
    const { count: resumeCount } = await supabase
      .from('resumes')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)

    const needsOnboarding =
      !profile?.onboarding_completed &&
      !profile?.has_uploaded_resume &&
      (!resumeCount || resumeCount === 0)

    return NextResponse.json({
      profile: {
        ...profile,
        email: user.email,
      },
      needsOnboarding,
      resumeCount: resumeCount || 0,
    })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Internal error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

// PUT: Update current user's profile
export async function PUT(request: NextRequest) {
  try {
    const supabase = await createClient()

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()

    const allowedFields = [
      'full_name',
      'avatar_url',
      'phone',
      'location',
      'headline',
      'summary',
      'website',
      'linkedin_url',
      'github_url',
      'portfolio_url',
      'skills',
      'experience',
      'education',
      'projects',
      'certifications',
      'onboarding_completed',
    ]

    const updates: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    }

    for (const key of allowedFields) {
      if (body[key] !== undefined) {
        updates[key] = body[key]
      }
    }

    const safeUpdates = sanitizeForPostgres(updates)

    const { data: updatedProfile, error: updateError } = await supabase
      .from('profiles')
      .update(safeUpdates)
      .eq('id', user.id)
      .select()
      .single()

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      profile: {
        ...updatedProfile,
        email: user.email,
      },
    })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Internal error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
