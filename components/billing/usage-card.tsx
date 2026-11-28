"use client"

import * as React from "react"
import { Zap, Clock, Infinity as InfinityIcon } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { UserSubscriptionInfo } from "@/lib/subscriptions/service"

interface UsageCardProps {
  subscription: UserSubscriptionInfo | null
}

export function UsageCard({ subscription }: UsageCardProps) {
  const isUnlimited = subscription?.is_unlimited || subscription?.plan === "unlimited"
  const currentUsage = subscription?.daily_usage_count || 0
  const limit = subscription?.plan_limit || 5
  const remaining = subscription?.remaining_today

  const percentage = isUnlimited
    ? 100
    : Math.min(100, Math.round((currentUsage / (limit || 1)) * 100))

  const isNearLimit = !isUnlimited && percentage >= 80

  return (
    <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-sm space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-500">
            <Zap className="size-5 fill-current" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-foreground">Usage Information</h3>
            <p className="text-xs text-muted-foreground">
              Daily AI job applications tracking and limit balance
            </p>
          </div>
        </div>

        <Badge
          variant="outline"
          className="text-xs font-semibold px-2.5 py-1 text-muted-foreground bg-muted/40 w-fit"
        >
          <Clock className="mr-1.5 size-3.5 text-primary" />
          Resets daily at 00:00 UTC
        </Badge>
      </div>

      {/* Usage Stats Box */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Applied Today */}
        <div className="rounded-xl border border-border/60 bg-muted/30 p-4 space-y-1">
          <span className="text-xs font-medium text-muted-foreground">
            AI Job Applies Used Today
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-foreground font-mono">
              {currentUsage}
            </span>
            <span className="text-xs text-muted-foreground font-medium">
              applications submitted
            </span>
          </div>
        </div>

        {/* Remaining Today */}
        <div className="rounded-xl border border-border/60 bg-muted/30 p-4 space-y-1">
          <span className="text-xs font-medium text-muted-foreground">
            Remaining Applies Today
          </span>
          <div className="flex items-center gap-2">
            {isUnlimited ? (
              <div className="flex items-center gap-2 text-primary font-black text-2xl">
                <InfinityIcon className="size-6 text-primary" />
                <span>Unlimited usage</span>
              </div>
            ) : (
              <div className="flex items-baseline gap-2">
                <span
                  className={`text-3xl font-black font-mono ${
                    isNearLimit ? "text-amber-500" : "text-foreground"
                  }`}
                >
                  {remaining}
                </span>
                <span className="text-xs text-muted-foreground font-medium">
                  of {limit} remaining
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Progress Bar (Visual representation) */}
      {!isUnlimited && (
        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between text-xs font-medium">
            <span className="text-muted-foreground">Daily Capacity Used</span>
            <span className={isNearLimit ? "text-amber-500 font-bold" : "text-foreground"}>
              {currentUsage} / {limit} ({percentage}%)
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                percentage >= 100
                  ? "bg-destructive"
                  : percentage >= 80
                  ? "bg-amber-500"
                  : "bg-primary"
              }`}
              style={{ width: `${percentage}%` }}
            />
          </div>
          {percentage >= 100 && (
            <p className="text-xs text-destructive font-medium">
              You have reached your daily quota. Upgrade your plan below to continue submitting applications today!
            </p>
          )}
        </div>
      )}

      {isUnlimited && (
        <div className="rounded-xl bg-primary/5 border border-primary/20 p-3.5 flex items-center gap-3">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <InfinityIcon className="size-4" />
          </div>
          <p className="text-xs text-muted-foreground">
            You are enjoying unrestricted AI job auto-applies with zero daily caps.
          </p>
        </div>
      )}
    </div>
  )
}
