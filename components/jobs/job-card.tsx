"use client"

import * as React from "react"
import {
  MapPin,
  DollarSign,
  ExternalLink,
  Bookmark,
  Sparkles,
  Building2,
  Clock,
  Briefcase,
  Layers,
  Loader2,
  CheckCircle2,
  Zap,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Job, PLATFORMS_CONFIG } from "@/lib/jobs/types"
import { useSubscription } from "@/components/subscription/subscription-provider"

interface JobCardProps {
  job: Job
  onToggleSave: (jobId: string, currentSaved: boolean) => Promise<void>
  onApplySuccess?: () => void
}

export function JobCard({ job, onToggleSave, onApplySuccess }: JobCardProps) {
  const [isSaving, setIsSaving] = React.useState(false)
  const [saved, setSaved] = React.useState(job.saved_status)
  const [applied, setApplied] = React.useState(Boolean(job.applied_status))
  const [isApplying, setIsApplying] = React.useState(false)
  const [logoError, setLogoError] = React.useState(false)
  const [applyFeedback, setApplyFeedback] = React.useState<string | null>(null)

  const { subscription, refreshSubscription, openUpgradeModal } = useSubscription()

  // Sync state if job prop updates
  React.useEffect(() => {
    setSaved(job.saved_status)
    setApplied(Boolean(job.applied_status))
  }, [job.saved_status, job.applied_status])

  const platformConfig = PLATFORMS_CONFIG[job.platform] || PLATFORMS_CONFIG.greenhouse

  const handleAiApply = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()

    if (applied || isApplying) return

    try {
      setIsApplying(true)
      setApplyFeedback(null)

      const res = await fetch("/api/jobs/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId: job.id, job }),
      })

      const data = await res.json()

      if (!res.ok) {
        if (res.status === 403 || data.upgradeRequired) {
          const required = data.plan === "pro" ? "unlimited" : "pro"
          openUpgradeModal(data.error, required)
          return
        }
        throw new Error(data.error || "Failed to submit application")
      }

      setApplied(true)
      setApplyFeedback("Application submitted!")
      await refreshSubscription()
      if (onApplySuccess) onApplySuccess()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error applying"
      setApplyFeedback(msg)
    } finally {
      setIsApplying(false)
    }
  }

  const handleSaveClick = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const nextSaved = !saved
    setSaved(nextSaved) // optimistic update
    setIsSaving(true)
    try {
      await onToggleSave(job.id, saved)
    } catch (err) {
      setSaved(!nextSaved) // rollback on error
      console.error("Failed to update save status:", err)
    } finally {
      setIsSaving(false)
    }
  }

  // Calculate match bar color based on percentage
  const matchColor =
    job.match_score >= 88
      ? "from-emerald-500 to-teal-500"
      : job.match_score >= 80
      ? "from-blue-500 to-indigo-500"
      : "from-amber-500 to-orange-500"

  const matchBadgeBg =
    job.match_score >= 88
      ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
      : job.match_score >= 80
      ? "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30"
      : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30"

  const initials = job.company
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()

  return (
    <div className="group relative flex flex-col justify-between rounded-xl border border-border/70 bg-card p-5 sm:p-6 shadow-sm transition-all duration-200 hover:border-primary/40 hover:shadow-md">
      <div>
        {/* Top Header: Company Logo, Job Title, Company, Platform Badge, Match Score */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            {/* Company Logo or Monogram Fallback */}
            <div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border/80 bg-muted/40 shadow-xs">
              {!logoError && job.company_logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={job.company_logo}
                  alt={`${job.company} logo`}
                  className="h-full w-full object-cover"
                  onError={() => setLogoError(true)}
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-primary/10 font-bold text-sm text-primary">
                  {initials || <Building2 className="h-5 w-5 text-muted-foreground" />}
                </div>
              )}
            </div>

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base sm:text-lg font-bold text-foreground leading-snug group-hover:text-primary transition-colors">
                  {job.title}
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-muted-foreground">
                <span className="font-semibold text-foreground/90 flex items-center gap-1">
                  <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
                  {job.company}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                  {job.location || "Remote"}
                </span>
              </div>
            </div>
          </div>

          {/* Right badges: Platform badge & AI Match percentage */}
          <div className="flex items-center sm:flex-col sm:items-end gap-2 shrink-0">
            <div className="flex items-center gap-2">
              {/* Platform Badge */}
              <Badge
                variant="outline"
                className={`text-xs px-2.5 py-0.5 font-semibold ${platformConfig.color.badgeBg}`}
              >
                <Layers className="mr-1 h-3 w-3" />
                {platformConfig.name}
              </Badge>

              {/* Match Score Badge */}
              <Badge
                variant="outline"
                className={`text-xs px-2.5 py-0.5 font-bold ${matchBadgeBg}`}
              >
                <Sparkles className="mr-1 h-3 w-3" />
                {job.match_score}% Match
              </Badge>
            </div>

            {/* Match Progress Bar */}
            <div className="w-28 sm:w-32 bg-muted rounded-full h-1.5 overflow-hidden mt-1 hidden sm:block">
              <div
                className={`h-full bg-gradient-to-r ${matchColor} transition-all duration-500`}
                style={{ width: `${job.match_score}%` }}
              />
            </div>
          </div>
        </div>

        {/* Mobile match progress bar */}
        <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden my-3 sm:hidden">
          <div
            className={`h-full bg-gradient-to-r ${matchColor} transition-all duration-500`}
            style={{ width: `${job.match_score}%` }}
          />
        </div>

        {/* Job Details Meta: Salary, Job Type, Experience Level */}
        <div className="mt-4 flex flex-wrap items-center gap-2 sm:gap-3 text-xs">
          {job.salary && (
            <div className="flex items-center gap-1 rounded-md bg-emerald-500/10 px-2.5 py-1 font-semibold text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
              <DollarSign className="h-3.5 w-3.5" />
              <span>{job.salary}</span>
            </div>
          )}

          {job.job_type && (
            <div className="flex items-center gap-1 rounded-md bg-muted/60 px-2.5 py-1 text-muted-foreground font-medium border border-border/40">
              <Clock className="h-3.5 w-3.5" />
              <span>{job.job_type}</span>
            </div>
          )}

          {job.experience_level && (
            <div className="flex items-center gap-1 rounded-md bg-muted/60 px-2.5 py-1 text-muted-foreground font-medium border border-border/40">
              <Briefcase className="h-3.5 w-3.5" />
              <span>{job.experience_level}</span>
            </div>
          )}
        </div>

        {/* Description Snippet */}
        {job.description && (
          <p className="mt-3 text-xs sm:text-sm text-muted-foreground line-clamp-2 leading-relaxed">
            {job.description}
          </p>
        )}

        {/* Tags / Tech Stack */}
        {job.tags && job.tags.length > 0 && (
          <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
            {job.tags.slice(0, 6).map((tag, idx) => (
              <span
                key={idx}
                className="inline-flex items-center rounded-md bg-muted/80 px-2 py-0.5 text-[11px] font-medium text-foreground/80 hover:bg-muted"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Footer Actions: Save, AI Auto-Apply, and Apply Now */}
      <div className="mt-5 pt-4 border-t border-border/50 flex flex-wrap items-center justify-between gap-3">
        <Button
          variant="outline"
          size="sm"
          onClick={handleSaveClick}
          disabled={isSaving}
          className={`gap-1.5 text-xs font-medium cursor-pointer transition-colors ${
            saved
              ? "border-primary/50 bg-primary/10 text-primary hover:bg-primary/20"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Bookmark className={`h-3.5 w-3.5 ${saved ? "fill-primary" : ""}`} />
          {saved ? "Saved" : "Save"}
        </Button>

        <div className="flex items-center gap-2">
          {/* AI Auto-Apply Button */}
          {applied ? (
            <Badge
              variant="outline"
              className="gap-1.5 text-xs font-semibold py-1 px-3 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
            >
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
              Applied with AI
            </Badge>
          ) : (
            <Button
              size="sm"
              onClick={handleAiApply}
              disabled={isApplying}
              className="gap-1.5 font-semibold text-xs cursor-pointer bg-gradient-to-r from-primary to-primary/90 text-primary-foreground shadow-xs hover:shadow-md"
            >
              {isApplying ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Checking & Applying...
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" />
                  AI Auto-Apply
                </>
              )}
            </Button>
          )}

          {/* External Application link */}
          <a
            href={job.job_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center"
          >
            <Button
              variant="ghost"
              size="sm"
              className="gap-1 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
            >
              Link
              <ExternalLink className="h-3 w-3" />
            </Button>
          </a>
        </div>
      </div>
    </div>
  )
}
