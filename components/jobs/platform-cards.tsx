"use client"

import * as React from "react"
import { Check, CheckCheck, Layers } from "lucide-react"
import { JobPlatform, PLATFORMS_CONFIG } from "@/lib/jobs/types"

interface PlatformCardsProps {
  selectedPlatforms: JobPlatform[]
  onTogglePlatform: (platform: JobPlatform) => void
  onSelectAll: () => void
  platformCounts: Record<JobPlatform, number>
}

// Custom Platform Logos
function GreenhouseLogo() {
  return (
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
      </svg>
    </div>
  )
}

function LeverLogo() {
  return (
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <path d="m10 15 5-3-5-3v6z" />
      </svg>
    </div>
  )
}

function WorkableLogo() {
  return (
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-500/15 text-teal-600 dark:text-teal-400">
      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <rect width="20" height="14" x="2" y="7" rx="2" ry="2" />
        <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
      </svg>
    </div>
  )
}

function WellfoundLogo() {
  return (
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400">
      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
      </svg>
    </div>
  )
}

const PLATFORM_LOGOS: Record<JobPlatform, React.ComponentType> = {
  greenhouse: GreenhouseLogo,
  lever: LeverLogo,
  workable: WorkableLogo,
  wellfound: WellfoundLogo,
}

export function PlatformCards({
  selectedPlatforms,
  onTogglePlatform,
  onSelectAll,
  platformCounts,
}: PlatformCardsProps) {
  const platforms: JobPlatform[] = ['greenhouse', 'lever', 'workable', 'wellfound']
  const allSelected = platforms.every((p) => selectedPlatforms.includes(p))

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-semibold text-foreground tracking-wide uppercase">
            Job Platforms
          </h2>
          <span className="text-xs text-muted-foreground">
            ({selectedPlatforms.length}/{platforms.length} active)
          </span>
        </div>

        <button
          onClick={onSelectAll}
          className="text-xs font-medium text-primary hover:text-primary/80 transition-colors flex items-center gap-1 cursor-pointer"
        >
          <CheckCheck className="h-3.5 w-3.5" />
          {allSelected ? "Selected All" : "Select All Platforms"}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {platforms.map((platformId) => {
          const config = PLATFORMS_CONFIG[platformId]
          const isSelected = selectedPlatforms.includes(platformId)
          const count = platformCounts[platformId] || 0
          const LogoComponent = PLATFORM_LOGOS[platformId]

          return (
            <div
              key={platformId}
              onClick={() => onTogglePlatform(platformId)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault()
                  onTogglePlatform(platformId)
                }
              }}
              className={`group relative flex flex-col justify-between rounded-xl border p-4 text-left transition-all duration-200 cursor-pointer select-none ${
                isSelected
                  ? `bg-card shadow-sm border-primary/50 ring-2 ring-primary/20 ${config.color.activeBorder}`
                  : "bg-card/50 border-border/60 hover:bg-card hover:border-border text-muted-foreground hover:text-foreground opacity-75 hover:opacity-100"
              }`}
            >
              {/* Top row: Logo, Name, and Selection Checkbox */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <LogoComponent />
                  <div>
                    <h3 className="font-semibold text-sm text-foreground flex items-center gap-1.5">
                      {config.name}
                    </h3>
                    <p className="text-[11px] text-muted-foreground font-mono">
                      {config.domain}
                    </p>
                  </div>
                </div>

                <div
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border text-[10px] transition-colors ${
                    isSelected
                      ? "border-primary bg-primary text-primary-foreground font-bold"
                      : "border-muted-foreground/30 bg-muted/30 group-hover:border-muted-foreground/60"
                  }`}
                >
                  {isSelected && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                </div>
              </div>

              {/* Bottom row: Description & Match Count */}
              <div className="mt-3 pt-2.5 border-t border-border/40 flex items-center justify-between text-xs">
                <span className="text-[11px] text-muted-foreground line-clamp-1 max-w-[140px]">
                  {config.description}
                </span>

                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                    isSelected
                      ? config.color.badgeBg
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {count} {count === 1 ? "match" : "matches"}
                </span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
