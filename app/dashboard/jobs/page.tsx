"use client"

import * as React from "react"
import { Sparkles, ArrowUpDown } from "lucide-react"
import { Job, JobPlatform } from "@/lib/jobs/types"
import { WelcomeBanner } from "@/components/jobs/welcome-banner"
import { PlatformCards } from "@/components/jobs/platform-cards"
import { JobCard } from "@/components/jobs/job-card"
import { JobsSidebar } from "@/components/jobs/jobs-sidebar"
import { JobsSkeleton } from "@/components/jobs/jobs-skeleton"
import { JobsEmptyState } from "@/components/jobs/jobs-empty-state"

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

type SortOption = "match_desc" | "newest" | "salary_desc"

export default function JobsPage() {
  const [loading, setLoading] = React.useState(true)
  const [refreshing, setRefreshing] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  // Data states
  const [jobs, setJobs] = React.useState<Job[]>([])
  const [profile, setProfile] = React.useState<ProfileData | null>(null)
  const [isCached, setIsCached] = React.useState(false)
  const [lastFetchedAt, setLastFetchedAt] = React.useState<string | null>(null)

  // Filter & Search states
  const [selectedPlatforms, setSelectedPlatforms] = React.useState<JobPlatform[]>([
    "greenhouse",
    "lever",
    "workable",
    "wellfound",
  ])
  const [searchQuery, setSearchQuery] = React.useState("")
  const [showSavedOnly, setShowSavedOnly] = React.useState(false)
  const [sortBy, setSortBy] = React.useState<SortOption>("match_desc")

  // Load initial jobs and profile on mount
  React.useEffect(() => {
    let isMounted = true

    async function loadInitial() {
      try {
        const [jobsRes, profileRes] = await Promise.all([
          fetch("/api/jobs"),
          fetch("/api/profile"),
        ])

        if (!isMounted) return

        if (jobsRes.ok) {
          const jobsData = await jobsRes.json()
          setJobs(jobsData.jobs || [])
          setIsCached(Boolean(jobsData.cached))
          setLastFetchedAt(jobsData.lastFetchedAt || null)
        } else {
          const errJson = await jobsRes.json().catch(() => ({}))
          setError(errJson.error || "Failed to fetch jobs")
        }

        if (profileRes.ok) {
          const profileData = await profileRes.json()
          setProfile(profileData.profile || null)
        }
      } catch (err: unknown) {
        if (!isMounted) return
        const msg = err instanceof Error ? err.message : "Failed to load jobs"
        setError(msg)
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    loadInitial()

    return () => {
      isMounted = false
    }
  }, [])

  // Explicit refresh action
  const handleRefresh = React.useCallback(async () => {
    try {
      setRefreshing(true)
      setError(null)

      const [jobsRes, profileRes] = await Promise.all([
        fetch("/api/jobs?refresh=true"),
        fetch("/api/profile"),
      ])

      if (jobsRes.ok) {
        const jobsData = await jobsRes.json()
        setJobs(jobsData.jobs || [])
        setIsCached(Boolean(jobsData.cached))
        setLastFetchedAt(jobsData.lastFetchedAt || null)
      } else {
        const errJson = await jobsRes.json().catch(() => ({}))
        setError(errJson.error || "Failed to refresh jobs")
      }

      if (profileRes.ok) {
        const profileData = await profileRes.json()
        setProfile(profileData.profile || null)
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to refresh jobs"
      setError(msg)
    } finally {
      setRefreshing(false)
    }
  }, [])

  // Handle toggling platform selection
  const handleTogglePlatform = (platform: JobPlatform) => {
    setSelectedPlatforms((prev) => {
      if (prev.includes(platform)) {
        return prev.filter((p) => p !== platform)
      } else {
        return [...prev, platform]
      }
    })
  }

  const handleSelectAllPlatforms = () => {
    const all: JobPlatform[] = ["greenhouse", "lever", "workable", "wellfound"]
    if (selectedPlatforms.length === all.length) {
      setSelectedPlatforms(["greenhouse"])
    } else {
      setSelectedPlatforms(all)
    }
  }

  // Handle save toggle on job card
  const handleToggleSave = async (jobId: string, currentSaved: boolean) => {
    const nextSaved = !currentSaved

    // Optimistic local update
    setJobs((prev) =>
      prev.map((j) => (j.id === jobId ? { ...j, saved_status: nextSaved } : j))
    )

    const res = await fetch(`/api/jobs/${jobId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ saved_status: nextSaved }),
    })

    if (!res.ok) {
      // Rollback on failure
      setJobs((prev) =>
        prev.map((j) => (j.id === jobId ? { ...j, saved_status: currentSaved } : j))
      )
      throw new Error("Failed to save job")
    }
  }

  // Count matches per platform
  const platformCounts = React.useMemo(() => {
    const counts: Record<JobPlatform, number> = {
      greenhouse: 0,
      lever: 0,
      workable: 0,
      wellfound: 0,
    }
    for (const job of jobs) {
      if (counts[job.platform] !== undefined) {
        counts[job.platform]++
      }
    }
    return counts
  }, [jobs])

  // Filtered and sorted jobs list
  const filteredJobs = React.useMemo(() => {
    return jobs.filter((job) => {
      // Platform filter
      if (!selectedPlatforms.includes(job.platform)) {
        return false
      }

      // Saved only filter
      if (showSavedOnly && !job.saved_status) {
        return false
      }

      // Search query filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim()
        const matchTitle = job.title?.toLowerCase().includes(q)
        const matchCompany = job.company?.toLowerCase().includes(q)
        const matchLocation = job.location?.toLowerCase().includes(q)
        const matchTags = Array.isArray(job.tags) && job.tags.some((t) => t.toLowerCase().includes(q))
        const matchDesc = job.description?.toLowerCase().includes(q)

        if (!matchTitle && !matchCompany && !matchLocation && !matchTags && !matchDesc) {
          return false
        }
      }

      return true
    }).sort((a, b) => {
      if (sortBy === "match_desc") {
        return b.match_score - a.match_score
      }
      if (sortBy === "newest") {
        return new Date(b.created_at || b.fetched_at).getTime() - new Date(a.created_at || a.fetched_at).getTime()
      }
      if (sortBy === "salary_desc") {
        const extractNum = (s: string | null) => {
          if (!s) return 0
          const m = s.match(/\d+/)
          return m ? parseInt(m[0], 10) : 0
        }
        return extractNum(b.salary) - extractNum(a.salary)
      }
      return 0
    })
  }, [jobs, selectedPlatforms, showSavedOnly, searchQuery, sortBy])

  const savedJobs = React.useMemo(() => {
    return jobs.filter((j) => j.saved_status)
  }, [jobs])

  if (loading) {
    return <JobsSkeleton />
  }

  if (error) {
    return (
      <div className="space-y-6">
        <JobsEmptyState
          type="error"
          errorMessage={error}
          onReset={handleRefresh}
          onRetry={handleRefresh}
        />
      </div>
    )
  }

  return (
    <div className="space-y-8 pb-12">
      {/* 1. Welcome Banner */}
      <WelcomeBanner
        userName={profile?.full_name || "there"}
        headline={profile?.headline || "Software Engineer"}
        totalMatches={filteredJobs.length}
        savedCount={savedJobs.length}
        isRefreshing={refreshing}
        isCached={isCached}
        lastFetchedAt={lastFetchedAt}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        showSavedOnly={showSavedOnly}
        onToggleSavedOnly={() => setShowSavedOnly((prev) => !prev)}
        onRefresh={handleRefresh}
      />

      {/* 2. Selectable Job Platform Cards */}
      <PlatformCards
        selectedPlatforms={selectedPlatforms}
        onTogglePlatform={handleTogglePlatform}
        onSelectAll={handleSelectAllPlatforms}
        platformCounts={platformCounts}
      />

      {/* 3. Main Content: Top Job Matches List & Right Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left / Center Column: Top Job Matches */}
        <section className="lg:col-span-8 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              <h2 className="text-lg font-bold text-foreground">
                Top Job Matches
              </h2>
              <span className="text-xs font-semibold text-muted-foreground px-2 py-0.5 rounded-full bg-muted">
                {filteredJobs.length} available
              </span>
            </div>

            {/* Sort Dropdown */}
            <div className="flex items-center gap-2 text-xs">
              <span className="text-muted-foreground flex items-center gap-1 font-medium">
                <ArrowUpDown className="h-3.5 w-3.5" />
                Sort:
              </span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="bg-card border border-border/80 rounded-md px-2.5 py-1 text-xs text-foreground focus:outline-hidden focus:ring-1 focus:ring-primary cursor-pointer font-medium"
              >
                <option value="match_desc">Highest AI Match</option>
                <option value="newest">Recently Discovered</option>
                <option value="salary_desc">Estimated Salary</option>
              </select>
            </div>
          </div>

          {/* Conditional Empty States */}
          {selectedPlatforms.length === 0 ? (
            <JobsEmptyState
              type="no_platforms"
              onReset={() =>
                setSelectedPlatforms(["greenhouse", "lever", "workable", "wellfound"])
              }
            />
          ) : showSavedOnly && filteredJobs.length === 0 ? (
            <JobsEmptyState
              type="no_saved"
              onReset={() => setShowSavedOnly(false)}
            />
          ) : filteredJobs.length === 0 ? (
            <JobsEmptyState
              type="no_results"
              onReset={() => {
                setSearchQuery("")
                setSelectedPlatforms(["greenhouse", "lever", "workable", "wellfound"])
              }}
            />
          ) : (
            <div className="space-y-4">
              {filteredJobs.map((job) => (
                <JobCard
                  key={job.id}
                  job={job}
                  onToggleSave={handleToggleSave}
                  onApplySuccess={() => {
                    setJobs((prev) =>
                      prev.map((j) =>
                        j.id === job.id ? { ...j, applied_status: true } : j
                      )
                    )
                  }}
                />
              ))}
            </div>
          )}
        </section>

        {/* Right Sidebar: Profile Completeness and Recent Activity */}
        <aside className="lg:col-span-4 sticky top-6">
          <JobsSidebar
            profile={profile}
            savedJobs={savedJobs}
            lastFetchedAt={lastFetchedAt}
            totalJobsCount={jobs.length}
          />
        </aside>
      </div>
    </div>
  )
}
