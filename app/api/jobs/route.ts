import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { fetchJobsForPlatform, ProfileContext } from '@/lib/jobs/brave-search'
import { JobPlatform, Job } from '@/lib/jobs/types'

const SIX_HOURS_MS = 6 * 60 * 60 * 1000
const ALL_PLATFORMS: JobPlatform[] = ['greenhouse', 'lever', 'workable', 'wellfound']

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const forceRefresh = searchParams.get('refresh') === 'true'
    const platformParam = searchParams.get('platforms')

    const targetPlatforms: JobPlatform[] = platformParam
      ? (platformParam.split(',').filter((p) =>
          ALL_PLATFORMS.includes(p as JobPlatform)
        ) as JobPlatform[])
      : ALL_PLATFORMS

    // Check if user has existing cached jobs in Supabase
    const { data: existingJobs, error: fetchError } = await supabase
      .from('jobs')
      .select('*')
      .eq('user_id', user.id)
      .order('match_score', { ascending: false })

    if (fetchError) {
      console.error('Error reading cached jobs:', fetchError)
    }

    let useCache = false
    let lastFetchedAt: string | null = null

    if (!forceRefresh && existingJobs && existingJobs.length > 0) {
      // Find latest fetched_at timestamp
      const timestamps = existingJobs
        .map((j) => (j.fetched_at ? new Date(j.fetched_at).getTime() : 0))
        .filter((t) => !isNaN(t) && t > 0)

      if (timestamps.length > 0) {
        const latestTime = Math.max(...timestamps)
        const elapsed = Date.now() - latestTime
        if (elapsed < SIX_HOURS_MS) {
          useCache = true
          lastFetchedAt = new Date(latestTime).toISOString()
        }
      }
    }

    // Return cached results if within 6 hours
    if (useCache && existingJobs && existingJobs.length > 0) {
      return NextResponse.json({
        jobs: existingJobs as Job[],
        cached: true,
        lastFetchedAt,
        platforms: ALL_PLATFORMS,
        usedLiveSearch: false,
      })
    }

    // Cache expired or no jobs or forceRefresh requested: Fetch from Brave Search API
    // 1. Fetch user's profile data from Supabase
    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single()

    const profileContext: ProfileContext = {
      fullName: profile?.full_name || '',
      headline: profile?.headline || 'Software Engineer',
      summary: profile?.summary || '',
      location: profile?.location || 'Remote',
      skills: Array.isArray(profile?.skills) ? profile?.skills : [],
      experience: Array.isArray(profile?.experience) ? profile?.experience : [],
      education: Array.isArray(profile?.education) ? profile?.education : [],
    }

    // Map existing saved_status or applied_status by job_url so we don't lose user's bookmarks
    const savedJobUrls = new Set<string>()
    const appliedJobUrls = new Set<string>()
    if (existingJobs) {
      for (const ej of existingJobs) {
        if (ej.saved_status) savedJobUrls.add(ej.job_url)
        if (ej.applied_status) appliedJobUrls.add(ej.job_url)
      }
    }

    // 2. Fetch jobs across platforms
    let usedLiveSearchOverall = false
    const fetchedJobsList: Array<Omit<Job, 'id' | 'user_id' | 'created_at'>> = []

    for (const platform of targetPlatforms) {
      const { jobs, usedLiveSearch } = await fetchJobsForPlatform(platform, profileContext)
      if (usedLiveSearch) usedLiveSearchOverall = true
      fetchedJobsList.push(...jobs)
    }

    // Prepare jobs for database insertion
    const nowIso = new Date().toISOString()
    const rowsToUpsert = fetchedJobsList.map((job) => ({
      user_id: user.id,
      platform: job.platform,
      title: job.title,
      company: job.company,
      company_logo: job.company_logo,
      location: job.location,
      salary: job.salary,
      job_type: job.job_type,
      experience_level: job.experience_level,
      description: job.description,
      tags: job.tags,
      match_score: job.match_score,
      job_url: job.job_url,
      source_url: job.source_url,
      applied_status: appliedJobUrls.has(job.job_url) ? true : job.applied_status,
      saved_status: savedJobUrls.has(job.job_url) ? true : job.saved_status,
      fetched_at: nowIso,
    }))

    // Upsert into Supabase jobs table
    const { error: upsertError } = await supabase
      .from('jobs')
      .upsert(rowsToUpsert, {
        onConflict: 'user_id,job_url',
      })

    if (upsertError) {
      console.error('Error upserting jobs into Supabase:', upsertError)
    }

    // Retrieve fresh jobs from Supabase
    const { data: freshJobs, error: reloadError } = await supabase
      .from('jobs')
      .select('*')
      .eq('user_id', user.id)
      .order('match_score', { ascending: false })

    if (reloadError || !freshJobs) {
      // Fallback to in-memory rows if re-query fails
      return NextResponse.json({
        jobs: rowsToUpsert.map((r, i) => ({ ...r, id: `temp-${i}`, created_at: nowIso })),
        cached: false,
        lastFetchedAt: nowIso,
        platforms: ALL_PLATFORMS,
        usedLiveSearch: usedLiveSearchOverall,
      })
    }

    return NextResponse.json({
      jobs: freshJobs as Job[],
      cached: false,
      lastFetchedAt: nowIso,
      platforms: ALL_PLATFORMS,
      usedLiveSearch: usedLiveSearchOverall,
    })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Internal server error'
    console.error('Jobs GET API error:', error)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
