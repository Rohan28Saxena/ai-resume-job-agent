"use client"

import * as React from "react"
import {
  ExternalLink,
  Settings,
  CreditCard,
  ArrowUpRight,
  Loader2,
  AlertCircle,
  Sparkles,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { UserSubscriptionInfo } from "@/lib/subscriptions/service"

interface ManageSubscriptionCardProps {
  subscription: UserSubscriptionInfo | null
  onScrollToPlans: () => void
}

export function ManageSubscriptionCard({
  subscription,
  onScrollToPlans,
}: ManageSubscriptionCardProps) {
  const [loadingPortal, setLoadingPortal] = React.useState(false)
  const [portalError, setPortalError] = React.useState<string | null>(null)

  const hasStripeCustomer = Boolean(subscription?.stripe_customer_id)
  const isPaidPlan = subscription?.plan === "pro" || subscription?.plan === "unlimited"

  const handleOpenPortal = async () => {
    try {
      setLoadingPortal(true)
      setPortalError(null)

      const res = await fetch("/api/subscription/portal", {
        method: "POST",
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || "Failed to open billing portal")
      }

      if (data.url) {
        window.location.href = data.url
      } else {
        throw new Error("No portal URL returned")
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error opening billing portal"
      setPortalError(msg)
    } finally {
      setLoadingPortal(false)
    }
  }

  return (
    <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-sm space-y-5">
      <div className="flex items-center gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Settings className="size-5" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-foreground">Manage Subscription</h3>
          <p className="text-xs text-muted-foreground">
            Update payment methods, switch tiers, download invoices, or cancel billing
          </p>
        </div>
      </div>

      {portalError && (
        <div className="rounded-lg bg-destructive/10 border border-destructive/20 p-3 text-xs text-destructive flex items-center gap-2">
          <AlertCircle className="size-4 shrink-0" />
          <span>{portalError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Stripe Customer Billing Portal Option */}
        <div className="rounded-xl border border-border/60 bg-muted/20 p-4 flex flex-col justify-between space-y-3">
          <div className="space-y-1">
            <span className="font-semibold text-sm text-foreground flex items-center gap-1.5">
              <CreditCard className="size-4 text-primary" />
              Stripe Customer Portal
            </span>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {hasStripeCustomer
                ? "Manage your stored credit cards, review official Stripe receipts, or manage renewal preferences."
                : "The Stripe Customer Portal is available once you subscribe to a paid Pro or Unlimited plan."}
            </p>
          </div>

          <Button
            variant="outline"
            size="sm"
            className="w-fit gap-2 font-medium text-xs cursor-pointer"
            disabled={!hasStripeCustomer || loadingPortal}
            onClick={handleOpenPortal}
          >
            {loadingPortal ? (
              <>
                <Loader2 className="size-3.5 animate-spin" />
                Opening Stripe Portal...
              </>
            ) : (
              <>
                Open Billing Portal
                <ExternalLink className="size-3.5" />
              </>
            )}
          </Button>
        </div>

        {/* Change or Upgrade Plan Option */}
        <div className="rounded-xl border border-border/60 bg-muted/20 p-4 flex flex-col justify-between space-y-3">
          <div className="space-y-1">
            <span className="font-semibold text-sm text-foreground flex items-center gap-1.5">
              <Sparkles className="size-4 text-primary" />
              Upgrade or Change Plan
            </span>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {isPaidPlan
                ? "Switch between Pro (25 applies/day) and Unlimited plans anytime with prorated billing."
                : "Upgrade from the Free plan to unlock 25 or unlimited AI job applies per day."}
            </p>
          </div>

          <Button
            size="sm"
            className="w-fit gap-2 font-semibold text-xs cursor-pointer shadow-xs"
            onClick={onScrollToPlans}
          >
            View Available Plans
            <ArrowUpRight className="size-3.5" />
          </Button>
        </div>
      </div>
    </div>
  )
}
