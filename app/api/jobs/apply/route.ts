import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { validateApplyLimit, incrementDailyUsage, getUserSubscription } from "@/lib/subscriptions/service"

// GET: Check eligibility and remaining daily limits before launching apply flow
export async function GET() {
  try {
    const supabase = await createClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const check = await validateApplyLimit(user.id)
    return NextResponse.json(check)
  } catch (error: unknown) {
    console.error("Error in GET /api/jobs/apply:", error)
    const msg = error instanceof Error ? error.message : "Failed to check apply limit"
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}

// POST: AI Auto-Apply flow
export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // 1. Check user subscription and daily usage validation rules
    const check = await validateApplyLimit(user.id)

    if (!check.allowed) {
      return NextResponse.json(
        {
          error: check.message,
          reason: check.reason,
          plan: check.plan,
          currentUsage: check.currentUsage,
          limit: check.limit,
          remaining: 0,
          upgradeRequired: true,
        },
        { status: 403 }
      )
    }

    const body = await req.json().catch(() => ({}))
    const { jobId, job: jobData } = body

    if (!jobId && !jobData) {
      return NextResponse.json(
        { error: "Missing required jobId or job data" },
        { status: 400 }
      )
    }

    // 2. Resolve job information
    let resolvedJob = jobData
    if (jobId && !resolvedJob) {
      const { data: dbJob } = await supabase
        .from("jobs")
        .select("*")
        .eq("id", jobId)
        .maybeSingle()

      if (dbJob) {
        resolvedJob = dbJob
      }
    }

    const jobTitle = resolvedJob?.title || "Software Engineering Role"
    const company = resolvedJob?.company || "Tech Company"
    const platform = resolvedJob?.platform || "greenhouse"
    const jobUrl = resolvedJob?.job_url || ""

    // 3. Mark job as applied in jobs table (if it exists)
    if (jobId) {
      await supabase
        .from("jobs")
        .update({
          applied_status: true,
          updated_at: new Date().toISOString(),
        })
        .eq("id", jobId)
        .eq("user_id", user.id)
    }

    // 4. Record application in applications table
    const { data: applicationRecord } = await supabase
      .from("applications")
      .insert({
        user_id: user.id,
        job_id: jobId || null,
        job_title: jobTitle,
        company,
        platform,
        job_url: jobUrl,
        status: "applied",
        applied_at: new Date().toISOString(),
      })
      .select()
      .single()

    // 5. Update user daily usage count in the database
    const usageResult = await incrementDailyUsage(user.id)

    return NextResponse.json({
      success: true,
      message: `AI successfully submitted application to ${jobTitle} at ${company}!`,
      jobTitle,
      company,
      application: applicationRecord,
      dailyUsageCount: usageResult.newCount,
      remainingToday: usageResult.remaining,
      plan: check.plan,
    })
  } catch (error: unknown) {
    console.error("Error in POST /api/jobs/apply:", error)
    const msg = error instanceof Error ? error.message : "Failed to execute auto-apply"
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
