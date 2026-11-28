"use client"

import * as React from "react"
import { Sparkles, RefreshCw, Search, Bookmark, CheckCircle2, Clock } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"

interface WelcomeBannerProps {
  userName: string
  headline?: string
  totalMatches: number
  savedCount: number
  isRefreshing: boolean
  isCached: boolean
  lastFetchedAt: string | null
  searchQuery: string
  onSearchChange: (query: string) => void
  showSavedOnly: boolean
  onToggleSavedOnly: () => void
  onRefresh: () => void
}

export function WelcomeBanner({
  userName,
  headline,
  totalMatches,
  savedCount,
  isRefreshing,
  isCached,
  lastFetchedAt,
  searchQuery,
  onSearchChange,
  showSavedOnly,
  onToggleSavedOnly,
  onRefresh,
}: WelcomeBannerProps) {
  // Format sync time purely without Date.now in render
  const formattedSyncTime = React.useMemo(() => {
    if (!lastFetchedAt) return "Just now"
    try {
      const date = new Date(lastFetchedAt)
      return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    } catch {
      return "Recently"
    }
  }, [lastFetchedAt])

  return (
    <div className="relative overflow-hidden rounded-2xl border border-border/60 bg-gradient-to-br from-primary/10 via-background to-accent/20 p-6 md:p-8 shadow-sm">
      {/* Background ambient decorative shapes */}
      <div className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-primary/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-emerald-500/10 blur-3xl" />

      <div className="relative z-10 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div className="max-w-2xl space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant="outline"
              className="bg-background/80 backdrop-blur-sm border-primary/30 text-primary px-2.5 py-1 text-xs font-semibold"
            >
              <Sparkles className="mr-1.5 h-3.5 w-3.5" />
              AI Match Engine
            </Badge>

            {isCached ? (
              <Badge
                variant="outline"
                className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-xs px-2.5 py-1"
                title="Jobs cached within the last 6 hours for instant loading"
              >
                <CheckCircle2 className="mr-1 h-3 w-3" />
                Cached (&lt;6h fresh)
              </Badge>
            ) : (
              <Badge
                variant="outline"
                className="bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30 text-xs px-2.5 py-1"
              >
                <Clock className="mr-1 h-3 w-3" />
                Live Brave Search
              </Badge>
            )}

            <span className="text-xs text-muted-foreground flex items-center">
              Synced {formattedSyncTime}
            </span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Welcome back, {userName || "Candidate"}!
          </h1>
          <p className="text-sm text-muted-foreground sm:text-base leading-relaxed">
            {headline ? (
              <>
                Curated job opportunities tailored for <strong className="text-foreground font-medium">{headline}</strong> across top applicant tracking platforms.
              </>
            ) : (
              "Explore high-affinity job matches indexed in real time from Greenhouse, Lever, Workable, and Wellfound."
            )}
          </p>
        </div>

        {/* Quick action buttons */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Button
            variant={showSavedOnly ? "default" : "outline"}
            size="sm"
            onClick={onToggleSavedOnly}
            className="gap-2 font-medium"
          >
            <Bookmark className={`h-4 w-4 ${showSavedOnly ? "fill-current" : ""}`} />
            Saved Jobs
            {savedCount > 0 && (
              <span className={`ml-0.5 rounded-full px-1.5 py-0.2 text-xs font-semibold ${
                showSavedOnly ? "bg-primary-foreground/20 text-primary-foreground" : "bg-muted text-foreground"
              }`}>
                {savedCount}
              </span>
            )}
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="gap-2 font-medium bg-background/80 hover:bg-background"
          >
            <RefreshCw className={`h-4 w-4 ${isRefreshing ? "animate-spin text-primary" : ""}`} />
            {isRefreshing ? "Syncing Jobs..." : "Refresh Matches"}
          </Button>
        </div>
      </div>

      {/* Filter & Live Search Bar */}
      <div className="relative z-10 mt-6 pt-5 border-t border-border/50 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Filter by title, company, or technology (e.g. React, Next.js)..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-9 bg-background/90 border-border/70 text-sm focus-visible:ring-1"
          />
          {searchQuery && (
            <button
              onClick={() => onSearchChange("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground hover:text-foreground"
            >
              Clear
            </button>
          )}
        </div>

        <div className="text-xs text-muted-foreground flex items-center justify-between sm:justify-end gap-3">
          <span>
            Showing <strong className="text-foreground">{totalMatches}</strong> match{totalMatches === 1 ? "" : "es"}
          </span>
        </div>
      </div>
    </div>
  )
}
