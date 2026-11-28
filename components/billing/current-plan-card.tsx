"use client"

import * as React from "react"
import { ShieldCheck, Calendar, CreditCard, Sparkles, CheckCircle2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { UserSubscriptionInfo } from "@/lib/subscriptions/service"
import { getPlanConfig } from "@/lib/stripe/config"

interface CurrentPlanCardProps {
  subscription: UserSubscriptionInfo | null
}

export function CurrentPlanCard({ subscription }: CurrentPlanCardProps) {
  const planKey = (subscription?.plan || "free").toLowerCase() as "free" | "pro" | "unlimited"
  const planConfig = getPlanConfig(planKey)

  const isUnlimited = subscription?.is_unlimited || planKey === "unlimited"
  const status = subscription?.status || "active"
  const paymentStatus = subscription?.payment_status || "paid"

  const formatDate = (dateStr?: string | null) => {
    if (!dateStr) return null
    try {
      return new Date(dateStr).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    } catch {
      return null
    }
  }

  const periodEndFormatted = formatDate(subscription?.current_period_end)

  return (
    <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-border/60">
        <div className="flex items-center gap-3.5">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Sparkles className="size-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xl font-bold text-foreground">
                {planConfig.name} Plan
              </h3>
              <Badge
                variant="outline"
                className={`text-xs font-semibold uppercase tracking-wider ${
                  status === "active"
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                    : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30"
                }`}
              >
                {status}
              </Badge>
              {paymentStatus === "paid" && (
                <Badge
                  variant="outline"
                  className="text-[11px] bg-primary/10 text-primary border-primary/20 hidden sm:inline-flex"
                >
                  <ShieldCheck className="mr-1 h-3 w-3" />
                  Verified
                </Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              {planConfig.description}
            </p>
          </div>
        </div>

        <div className="text-left sm:text-right">
          <div className="flex items-baseline sm:justify-end gap-1">
            <span className="text-2xl font-black text-foreground">
              ${planConfig.price}
            </span>
            <span className="text-xs text-muted-foreground">/{planConfig.interval}</span>
          </div>
          <span className="text-[11px] text-muted-foreground block">
            {planConfig.price === 0 ? "Free forever" : "Billed monthly via Stripe"}
          </span>
        </div>
      </div>

      {/* Plan Details & Limits Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-5 text-xs">
        <div className="rounded-xl border border-border/60 bg-muted/30 p-3.5 space-y-1">
          <span className="text-muted-foreground font-medium flex items-center gap-1.5">
            <CreditCard className="size-3.5 text-primary" />
            Plan Limit
          </span>
          <p className="text-sm font-bold text-foreground">
            {isUnlimited ? (
              <span className="text-primary flex items-center gap-1">
                Unlimited AI Applies
              </span>
            ) : (
              `${planConfig.limit} applies / day`
            )}
          </p>
          <span className="text-[11px] text-muted-foreground">
            {isUnlimited ? "No daily application cap" : "Resets daily at 00:00 UTC"}
          </span>
        </div>

        <div className="rounded-xl border border-border/60 bg-muted/30 p-3.5 space-y-1">
          <span className="text-muted-foreground font-medium flex items-center gap-1.5">
            <Calendar className="size-3.5 text-primary" />
            Billing Cycle
          </span>
          <p className="text-sm font-bold text-foreground">
            {periodEndFormatted ? `Renews ${periodEndFormatted}` : "Rolling Free Tier"}
          </p>
          <span className="text-[11px] text-muted-foreground">
            {subscription?.cancel_at_period_end
              ? "Cancels at end of cycle"
              : "Auto-renewing subscription"}
          </span>
        </div>

        <div className="rounded-xl border border-border/60 bg-muted/30 p-3.5 space-y-1">
          <span className="text-muted-foreground font-medium flex items-center gap-1.5">
            <CheckCircle2 className="size-3.5 text-primary" />
            Payment Status
          </span>
          <p className="text-sm font-bold capitalize text-foreground flex items-center gap-1.5">
            <span
              className={`size-2 rounded-full ${
                paymentStatus === "paid" ? "bg-emerald-500" : "bg-amber-500"
              }`}
            />
            {paymentStatus}
          </p>
          <span className="text-[11px] text-muted-foreground">
            {subscription?.stripe_subscription_id ? "Active on Stripe" : "No payment required"}
          </span>
        </div>
      </div>
    </div>
  )
}
