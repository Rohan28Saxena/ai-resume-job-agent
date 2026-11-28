"use client"

import * as React from "react"
import Link from "next/link"
import {
  UserCheck,
  CheckCircle2,
  Circle,
  ArrowRight,
  Bookmark,
  Sparkles,
  Clock,
  Briefcase,
  Layers,
  ChevronRight,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Job, PLATFORMS_CONFIG } from "@/lib/jobs/types"
import { useSubscription } from "@/components/subscription/subscription-provider"
import { Zap, Infinity as InfinityIcon } from "lucide-react"

interface ProfileData {
  full_name?: string
  headline?: string
  summary?: string
  location?: string
  skills?: string[]
  experience?: Array<unknown>
  education?: Array<unknown>
  has_uploaded_resume?: boolean
}

interface JobsSidebarProps {
  profile: ProfileData | null
  savedJobs: Job[]
  lastFetchedAt: string | null
  totalJobsCount: number
}

export function JobsSidebar({
  profile,
  savedJobs,
  lastFetchedAt,
  totalJobsCount,
}: JobsSidebarProps) {
  // Compute profile completeness criteria
  const checklist = React.useMemo(() => {
    const hasName = Boolean(profile?.full_name?.trim())
    const hasHeadline = Boolean(profile?.headline?.trim())
    const hasSummary = Boolean(profile?.summary?.trim())
    const hasLocation = Boolean(profile?.location?.trim())
    const hasSkills = Boolean(Array.isArray(profile?.skills) && profile.skills.length >= 3)
    const hasExperience = Boolean(
      Array.isArray(profile?.experience) && profile.experience.length >= 1
    )
    const hasEducation = Boolean(
      Array.isArray(profile?.education) && profile.education.length >= 1
    )

    return [
      {
        id: "headline",
        label: "Target Role & Headline",
        description: "Helps AI match exact job titles",
        completed: hasHeadline,
        weight: 20,
      },
      {
        id: "skills",
        label: "Core Skills (3+)",
        description: "Used to match required tech stack",
        completed: hasSkills,
        weight: 25,
      },
      {
        id: "experience",
        label: "Work Experience",
        description: "Aligns seniority level and responsibilities",
        completed: hasExperience,
        weight: 20,
      },
      {
        id: "education",
        label: "Education / Background",
        description: "Verifies degree and academic credentials",
        completed: hasEducation,
        weight: 15,
      },
      {
        id: "location",
        label: "Preferred Location",
        description: "Filters remote, hybrid, or local roles",
        completed: hasLocation,
        weight: 10,
      },
      {
        id: "summary",
        label: "Career Summary",
        description: "Enriches semantic match scores",
        completed: hasSummary,
        weight: 10,
      },
    ]
  }, [profile])

  const completenessPercentage = React.useMemo(() => {
    return checklist.reduce(
      (acc, item) => (item.completed ? acc + item.weight : acc),
      0
    )
  }, [checklist])

  // Format sync time purely without calling Date.now in render
  const formattedSyncTime = React.useMemo(() => {
    if (!lastFetchedAt) return "Recently"
    try {
      const date = new Date(lastFetchedAt)
      return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    } catch {
      return "Recently"
    }
  }, [lastFetchedAt])

  const { subscription, openUpgradeModal } = useSubscription()
  const isUnlimited = subscription?.is_unlimited || subscription?.plan === "unlimited"
  const currentUsage = subscription?.daily_usage_count ?? 0
  const totalLimit = isUnlimited ? 999 : (subscription?.plan_limit ?? 5)
  const remainingToday = isUnlimited ? "Unlimited" : Math.max(0, totalLimit - currentUsage)
  const quotaPercentage = isUnlimited
    ? 100
    : Math.min(100, Math.round((currentUsage / (totalLimit || 1)) * 100))

  return (
    <div className="space-y-6">
      {/* 0. Daily AI Quota Card */}
      <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-sm space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-border/50">
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-amber-500 fill-current" />
            <h3 className="font-semibold text-sm text-foreground">
              Daily AI Applies
            </h3>
          </div>
          <span className="text-[11px] font-bold text-muted-foreground uppercase">
            {subscription?.plan_name || "Free Plan"}
          </span>
        </div>

        <div className="flex items-baseline justify-between text-xs">
          <span className="text-muted-foreground">Remaining today:</span>
          {isUnlimited ? (
            <span className="font-bold text-primary flex items-center gap-1">
              <InfinityIcon className="h-3.5 w-3.5" />
              Unlimited
            </span>
          ) : (
            <span className="font-bold font-mono text-foreground">
              {remainingToday} of {totalLimit}
            </span>
          )}
        </div>

        {!isUnlimited && (
          <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
            <div
              className={`h-full transition-all duration-500 rounded-full ${
                quotaPercentage >= 100
                  ? "bg-destructive"
                  : quotaPercentage >= 80
                  ? "bg-amber-500"
                  : "bg-primary"
              }`}
              style={{ width: `${quotaPercentage}%` }}
            />
          </div>
        )}

        <div className="pt-1 flex items-center justify-between text-xs">
          <span className="text-[10px] text-muted-foreground">
            {currentUsage} used today
          </span>
          <Link
            href="/dashboard/billing"
            className="text-[11px] font-semibold text-primary hover:underline inline-flex items-center gap-0.5"
          >
            {subscription?.plan === "unlimited" ? "Manage" : "Upgrade"}
            <ChevronRight className="h-3 w-3" />
          </Link>
        </div>
      </div>

      {/* 1. Profile Completeness Widget */}
      <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-sm">
        <div className="flex items-center justify-between pb-3 border-b border-border/50">
          <div className="flex items-center gap-2">
            <UserCheck className="h-4 w-4 text-primary" />
            <h3 className="font-semibold text-sm text-foreground">
              Profile Completeness
            </h3>
          </div>
          <span className="text-xs font-bold text-primary px-2 py-0.5 rounded-full bg-primary/10">
            {completenessPercentage}%
          </span>
        </div>

        {/* Progress bar */}
        <div className="mt-4 space-y-2">
          <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
            <div
              className={`h-full transition-all duration-700 rounded-full ${
                completenessPercentage >= 80
                  ? "bg-emerald-500"
                  : completenessPercentage >= 50
                  ? "bg-primary"
                  : "bg-amber-500"
              }`}
              style={{ width: `${completenessPercentage}%` }}
            />
          </div>
          <p className="text-[11px] text-muted-foreground">
            {completenessPercentage === 100
              ? "Your profile is fully optimized for AI matching!"
              : "Complete your profile to unlock higher accuracy job scoring."}
          </p>
        </div>

        {/* Checklist */}
        <div className="mt-4 space-y-2.5">
          {checklist.map((item) => (
            <div
              key={item.id}
              className="flex items-start gap-2.5 text-xs text-muted-foreground"
            >
              {item.completed ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
              ) : (
                <Circle className="h-4 w-4 text-muted-foreground/40 shrink-0 mt-0.5" />
              )}
              <div className="flex-1 min-w-0">
                <span
                  className={`font-medium ${
                    item.completed ? "text-foreground line-through opacity-75" : "text-foreground"
                  }`}
                >
                  {item.label}
                </span>
                <p className="text-[10px] text-muted-foreground line-clamp-1">
                  {item.description}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Action Button */}
        <div className="mt-5 pt-3 border-t border-border/40">
          <Link href="/dashboard/profile" className="block">
            <Button
              variant="outline"
              size="sm"
              className="w-full justify-between text-xs font-medium cursor-pointer hover:bg-primary/5 hover:text-primary hover:border-primary/40"
            >
              <span>Update Profile</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>
      </div>

      {/* 2. Recent Activity Widget */}
      <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-sm">
        <div className="flex items-center justify-between pb-3 border-b border-border/50">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-primary" />
            <h3 className="font-semibold text-sm text-foreground">
              Recent Activity
            </h3>
          </div>
          <span className="text-[11px] text-muted-foreground">Live Feed</span>
        </div>

        <div className="mt-4 space-y-3.5">
          {/* Recent Sync Event */}
          <div className="flex items-start gap-3 text-xs">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Sparkles className="h-3.5 w-3.5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-foreground text-xs leading-snug">
                Fetched {totalJobsCount} matching roles
              </p>
              <p className="text-[11px] text-muted-foreground">
                Greenhouse, Lever, Workable & Wellfound
              </p>
              <span className="text-[10px] text-muted-foreground font-mono">
                {formattedSyncTime}
              </span>
            </div>
          </div>

          {/* Saved Jobs in Activity */}
          {savedJobs.length > 0 ? (
            savedJobs.slice(0, 4).map((sj) => {
              const platform = PLATFORMS_CONFIG[sj.platform]
              return (
                <div key={sj.id} className="flex items-start gap-3 text-xs pt-2 border-t border-border/30">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                    <Bookmark className="h-3.5 w-3.5 fill-current" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-foreground text-xs truncate">
                      Saved {sj.title}
                    </p>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {sj.company} • {platform.name}
                    </p>
                    <a
                      href={sj.job_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[10px] text-primary hover:underline font-medium mt-0.5"
                    >
                      View Job <ChevronRight className="h-2.5 w-2.5" />
                    </a>
                  </div>
                </div>
              )
            })
          ) : (
            <div className="rounded-lg bg-muted/40 p-3 text-center text-xs text-muted-foreground">
              <Bookmark className="mx-auto h-4 w-4 mb-1 text-muted-foreground/60" />
              <p className="text-[11px]">No saved jobs yet.</p>
              <p className="text-[10px] text-muted-foreground/80 mt-0.5">
                Click &quot;Save&quot; on any job card to track it here.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
