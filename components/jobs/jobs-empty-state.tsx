"use client"

import * as React from "react"
import { Briefcase, AlertCircle, RefreshCw, FilterX } from "lucide-react"
import { Button } from "@/components/ui/button"

interface JobsEmptyStateProps {
  type: "no_results" | "no_platforms" | "error" | "no_saved"
  errorMessage?: string
  onReset: () => void
  onRetry?: () => void
}

export function JobsEmptyState({
  type,
  errorMessage,
  onReset,
  onRetry,
}: JobsEmptyStateProps) {
  if (type === "error") {
    return (
      <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-8 text-center space-y-3">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
          <AlertCircle className="h-6 w-6" />
        </div>
        <h3 className="text-base font-semibold text-foreground">
          Unable to Load Jobs
        </h3>
        <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto">
          {errorMessage || "An error occurred while communicating with the Brave Search API and job database."}
        </p>
        <div className="pt-2">
          <Button
            size="sm"
            onClick={onRetry || onReset}
            className="gap-2 cursor-pointer font-medium"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Try Again
          </Button>
        </div>
      </div>
    )
  }

  if (type === "no_platforms") {
    return (
      <div className="rounded-2xl border border-border/70 bg-card/60 p-8 text-center space-y-3">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <FilterX className="h-6 w-6" />
        </div>
        <h3 className="text-base font-semibold text-foreground">
          No Platforms Selected
        </h3>
        <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto">
          Please select at least one job platform above (Greenhouse, Lever, Workable, or Wellfound) to display matching opportunities.
        </p>
        <div className="pt-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onReset}
            className="cursor-pointer font-medium"
          >
            Select All Platforms
          </Button>
        </div>
      </div>
    )
  }

  if (type === "no_saved") {
    return (
      <div className="rounded-2xl border border-border/70 bg-card/60 p-8 text-center space-y-3">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Briefcase className="h-6 w-6" />
        </div>
        <h3 className="text-base font-semibold text-foreground">
          No Saved Jobs Yet
        </h3>
        <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto">
          You haven&apos;t saved any jobs yet. Browse your top matches and click the &quot;Save&quot; button on any role to bookmark it for later.
        </p>
        <div className="pt-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onReset}
            className="cursor-pointer font-medium"
          >
            Show All Matches
          </Button>
        </div>
      </div>
    )
  }

  // Default: no_results from search query
  return (
    <div className="rounded-2xl border border-border/70 bg-card/60 p-8 text-center space-y-3">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-muted text-muted-foreground">
        <Briefcase className="h-6 w-6" />
      </div>
      <h3 className="text-base font-semibold text-foreground">
        No Matching Jobs Found
      </h3>
      <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto">
        We couldn&apos;t find any roles matching your current search query. Try searching for different skills, title, or resetting filters.
      </p>
      <div className="pt-2">
        <Button
          variant="outline"
          size="sm"
          onClick={onReset}
          className="cursor-pointer font-medium"
        >
          Clear Search Filters
        </Button>
      </div>
    </div>
  )
}
