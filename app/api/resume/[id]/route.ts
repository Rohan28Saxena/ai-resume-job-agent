import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { sanitizeForPostgres } from '@/lib/resume/parser'

interface Params {
  params: Promise<{ id: string }>
}

// GET: Generate signed download URL or fetch single resume
export async function GET(request: NextRequest, { params }: Params) {
  try {
    const { id } = await params
    const supabase = await createClient()

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data: resume, error } = await supabase
      .from('resumes')
      .select('*')
      .eq('id', id)
      .eq('user_id', user.id)
      .single()

    if (error || !resume) {
      return NextResponse.json({ error: 'Resume not found' }, { status: 404 })
    }

    // Generate signed download URL valid for 60 minutes
    const { data: signedData, error: signError } = await supabase.storage
      .from('resumes')
      .createSignedUrl(resume.file_path, 3600, {
        download: resume.file_name,
      })

    if (signError) {
      // Fallback to public URL
      const { data: publicUrl } = supabase.storage
        .from('resumes')
        .getPublicUrl(resume.file_path)

      return NextResponse.json({
        resume,
        downloadUrl: publicUrl.publicUrl,
      })
    }

    return NextResponse.json({
      resume,
      downloadUrl: signedData.signedUrl,
    })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Internal error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

// DELETE: Delete resume from storage and database
export async function DELETE(request: NextRequest, { params }: Params) {
  try {
    const { id } = await params
    const supabase = await createClient()

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get file path before deleting
    const { data: resume, error: fetchError } = await supabase
      .from('resumes')
      .select('file_path')
      .eq('id', id)
      .eq('user_id', user.id)
      .single()

    if (fetchError || !resume) {
      return NextResponse.json({ error: 'Resume not found' }, { status: 404 })
    }

    // Delete from Supabase Storage
    await supabase.storage.from('resumes').remove([resume.file_path])

    // Delete from resumes table
    const { error: deleteError } = await supabase
      .from('resumes')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id)

    if (deleteError) {
      return NextResponse.json({ error: deleteError.message }, { status: 500 })
    }

    return NextResponse.json({ success: true, message: 'Resume deleted successfully' })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Internal error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

// POST: Re-apply this resume's parsed data to user's profile
export async function POST(request: NextRequest, { params }: Params) {
  try {
    const { id } = await params
    const supabase = await createClient()

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data: resume, error: fetchError } = await supabase
      .from('resumes')
      .select('parsed_data')
      .eq('id', id)
      .eq('user_id', user.id)
      .single()

    if (fetchError || !resume || !resume.parsed_data) {
      return NextResponse.json({ error: 'Resume parsed data not found' }, { status: 404 })
    }

    const parsedData = resume.parsed_data

    const profileUpdates = sanitizeForPostgres({
      full_name: parsedData.fullName || user.user_metadata?.full_name,
      phone: parsedData.phone || null,
      location: parsedData.location || null,
      headline: parsedData.headline || null,
      summary: parsedData.summary || null,
      website: parsedData.website || null,
      linkedin_url: parsedData.linkedIn || null,
      github_url: parsedData.gitHub || null,
      portfolio_url: parsedData.portfolio || parsedData.website || null,
      skills: parsedData.skills || [],
      experience: parsedData.experience || [],
      education: parsedData.education || [],
      projects: parsedData.projects || [],
      certifications: parsedData.certifications || [],
      updated_at: new Date().toISOString(),
    })

    const { error: updateError } = await supabase
      .from('profiles')
      .update(profileUpdates)
      .eq('id', user.id)

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: 'Profile updated with data from this resume!',
      profile: profileUpdates,
    })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Internal error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
