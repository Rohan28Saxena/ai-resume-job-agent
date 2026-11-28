"use client"

import * as React from "react"
import Link from "next/link"
import {
  Clock,
  Briefcase,
  ExternalLink,
  CheckCircle2,
  Calendar,
  Sparkles,
  ArrowRight,
  Loader2,
  Filter,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"

interface Application {
  id: string
  job_id: string | null
  job_title: string
  company: string
  platform: string
  job_url: string | null
  status: string
  applied_at: string
}

export default function ApplicationsPage() {
  const [applications, setApplications] = React.useState<Application[]>([])
  const [loading, setLoading] = React.useState(true)
  const [statusFilter, setStatusFilter] = React.useState<string>("all")

  React.useEffect(() => {
    async function loadApplications() {
      try {
        const res = await fetch("/api/applications")
        if (res.ok) {
          const data = await res.json()
          setApplications(data.applications || [])
        }
      } catch (err) {
        console.error("Failed to load applications:", err)
      } finally {
        setLoading(false)
      }
    }

    loadApplications()
  }, [])

  const filteredApps = React.useMemo(() => {
    if (statusFilter === "all") return applications
    return applications.filter((app) => app.status === statusFilter)
  }, [applications, statusFilter])

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    } catch {
      return dateStr
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status.toLowerCase()) {
      case "applied":
        return (
          <Badge
            variant="outline"
            className="bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30 text-xs font-semibold"
          >
            <Clock className="mr-1 size-3" />
            Applied
          </Badge>
        )
      case "interviewing":
        return (
          <Badge
            variant="outline"
            className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30 text-xs font-semibold"
          >
            <Sparkles className="mr-1 size-3" />
            Interviewing
          </Badge>
        )
      case "offered":
        return (
          <Badge
            variant="outline"
            className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-xs font-semibold"
          >
            <CheckCircle2 className="mr-1 size-3" />
            Offer Received
          </Badge>
        )
      default:
        return (
          <Badge variant="outline" className="text-xs font-semibold capitalize">
            {status}
          </Badge>
        )
    }
  }

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center space-x-3 text-muted-foreground">
        <Loader2 className="size-6 animate-spin text-primary" />
        <span className="text-sm font-medium">Loading applications...</span>
      </div>
    )
  }

  return (
    <div className="space-y-8 pb-16 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
        <div>
          <div className="flex items-center gap-2">
            <Clock className="size-5 text-primary" />
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Application Status
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Real-time tracking of AI-submitted job applications, recruiter responses, and interview stages.
          </p>
        </div>

        <Link href="/dashboard/jobs">
          <Button size="sm" className="gap-1.5 font-semibold text-xs cursor-pointer">
            Browse More Jobs
            <ArrowRight className="size-3.5" />
          </Button>
        </Link>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-border/80 bg-card p-4 space-y-1 shadow-xs">
          <span className="text-xs font-medium text-muted-foreground">Total Applications</span>
          <p className="text-2xl font-black text-foreground font-mono">{applications.length}</p>
        </div>
        <div className="rounded-xl border border-border/80 bg-card p-4 space-y-1 shadow-xs">
          <span className="text-xs font-medium text-muted-foreground">Active Tracking</span>
          <p className="text-2xl font-black text-primary font-mono">
            {applications.filter((a) => a.status === "applied" || a.status === "interviewing").length}
          </p>
        </div>
        <div className="rounded-xl border border-border/80 bg-card p-4 space-y-1 shadow-xs">
          <span className="text-xs font-medium text-muted-foreground">Interview Stage</span>
          <p className="text-2xl font-black text-amber-500 font-mono">
            {applications.filter((a) => a.status === "interviewing").length}
          </p>
        </div>
      </div>

      {/* Applications List */}
      <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border/60">
          <h3 className="font-bold text-base text-foreground">Submitted Applications</h3>
          <div className="flex items-center gap-2 text-xs">
            <Filter className="size-3.5 text-muted-foreground" />
            <span className="text-muted-foreground">Filter:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-card border border-border/80 rounded-md px-2.5 py-1 text-xs text-foreground cursor-pointer font-medium"
            >
              <option value="all">All ({applications.length})</option>
              <option value="applied">Applied</option>
              <option value="interviewing">Interviewing</option>
              <option value="offered">Offer Received</option>
            </select>
          </div>
        </div>

        {filteredApps.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border/80 p-8 text-center space-y-3">
            <Briefcase className="size-8 text-muted-foreground/50 mx-auto" />
            <h4 className="text-sm font-semibold text-foreground">No Applications Found</h4>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              You haven&apos;t auto-applied to any jobs in this category yet. Head to the Jobs page to discover top matches and submit AI applications.
            </p>
            <Link href="/dashboard/jobs" className="inline-block pt-2">
              <Button size="sm" variant="outline" className="text-xs gap-1.5 cursor-pointer">
                Discover Jobs
                <ArrowRight className="size-3.5" />
              </Button>
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-border/40">
            {filteredApps.map((app) => (
              <div
                key={app.id}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-muted/15 px-2 rounded-lg transition-colors"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="font-bold text-sm text-foreground truncate">
                      {app.job_title}
                    </h4>
                    <span className="text-xs text-muted-foreground font-semibold">
                      at {app.company}
                    </span>
                    <Badge variant="secondary" className="text-[10px] uppercase font-bold px-1.5 py-0.5">
                      {app.platform}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Calendar className="size-3" />
                      Applied on {formatDate(app.applied_at)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  {getStatusBadge(app.status)}
                  {app.job_url && (
                    <a
                      href={app.job_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-primary hover:underline font-medium"
                    >
                      Job Post
                      <ExternalLink className="size-3" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
