import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { parseResume, sanitizeForPostgres } from '@/lib/resume/parser'

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()

    // 1. Authenticate user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // 2. Parse FormData
    const formData = await request.formData()
    const file = formData.get('file') as File | null

    if (!file) {
      return NextResponse.json({ error: 'No resume file provided' }, { status: 400 })
    }

    // Validate size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'File size exceeds 10MB limit' },
        { status: 400 }
      )
    }

    const fileName = file.name
    let mimeType = file.type || 'application/pdf'
    if (!mimeType || mimeType === 'application/octet-stream') {
      const lower = fileName.toLowerCase()
      if (lower.endsWith('.pdf')) mimeType = 'application/pdf'
      else if (lower.endsWith('.docx')) mimeType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      else if (lower.endsWith('.doc')) mimeType = 'application/msword'
      else if (lower.endsWith('.txt')) mimeType = 'text/plain'
      else mimeType = 'application/pdf'
    }

    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    // 3. Upload to Supabase Storage
    const sanitizedName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_')
    const filePath = `${user.id}/${Date.now()}-${sanitizedName}`

    const { error: storageError } = await supabase.storage
      .from('resumes')
      .upload(filePath, buffer, {
        contentType: mimeType,
        upsert: true,
      })

    if (storageError) {
      console.error('Storage upload error:', storageError)
      return NextResponse.json(
        { error: `Storage upload failed: ${storageError.message}` },
        { status: 500 }
      )
    }

    // 4. Parse the resume
    let parsedData
    try {
      parsedData = await parseResume(buffer, fileName, mimeType)
    } catch (parseError: unknown) {
      console.error('Resume parsing error:', parseError)
      const message = parseError instanceof Error ? parseError.message : 'Failed to parse resume text'
      return NextResponse.json(
        { error: `Resume parsing failed: ${message}` },
        { status: 422 }
      )
    }

    // 5. Sanitize and insert record into `public.resumes`
    const safeParsedData = sanitizeForPostgres(parsedData)
    const safeFileName = sanitizeForPostgres(fileName)

    const { data: resumeRecord, error: resumeInsertError } = await supabase
      .from('resumes')
      .insert({
        user_id: user.id,
        file_name: safeFileName,
        file_path: filePath,
        file_size: file.size,
        file_type: mimeType,
        parsed_data: safeParsedData,
      })
      .select()
      .single()

    if (resumeInsertError) {
      console.error('Database insert error for resume:', resumeInsertError)
      return NextResponse.json(
        { error: `Failed to save resume record: ${resumeInsertError.message}` },
        { status: 500 }
      )
    }

    // 6. Automatically populate/update the user's Profile in `public.profiles`
    const { data: currentProfile } = await supabase
      .from('profiles')
      .select('full_name')
      .eq('id', user.id)
      .single()

    const candidateFullName =
      (currentProfile?.full_name && currentProfile.full_name !== 'User')
        ? currentProfile.full_name
        : (safeParsedData.fullName || user.user_metadata?.full_name || 'Candidate')

    const profileUpdates = sanitizeForPostgres({
      full_name: candidateFullName,
      phone: safeParsedData.phone || null,
      location: safeParsedData.location || null,
      headline: safeParsedData.headline || null,
      summary: safeParsedData.summary || null,
      website: safeParsedData.website || null,
      linkedin_url: safeParsedData.linkedIn || null,
      github_url: safeParsedData.gitHub || null,
      portfolio_url: safeParsedData.portfolio || safeParsedData.website || null,
      skills: safeParsedData.skills || [],
      experience: safeParsedData.experience || [],
      education: safeParsedData.education || [],
      projects: safeParsedData.projects || [],
      certifications: safeParsedData.certifications || [],
      has_uploaded_resume: true,
      onboarding_completed: true,
      updated_at: new Date().toISOString(),
    })

    const { error: profileUpdateError } = await supabase
      .from('profiles')
      .update(profileUpdates)
      .eq('id', user.id)

    if (profileUpdateError) {
      console.error('Failed to auto-populate profile:', profileUpdateError)
      // Even if profile update has non-fatal error, resume is saved
    }

    return NextResponse.json({
      success: true,
      message: 'Resume uploaded and parsed successfully!',
      resume: resumeRecord,
      profile: {
        ...profileUpdates,
        email: user.email,
      },
    })
  } catch (error: unknown) {
    console.error('Unexpected error in resume upload & parse route:', error)
    const message = error instanceof Error ? error.message : 'Internal server error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
