"use client"

import * as React from "react"
import { useSearchParams } from "next/navigation"
import {
  CreditCard,
  Sparkles,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Loader2,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { CurrentPlanCard } from "@/components/billing/current-plan-card"
import { UsageCard } from "@/components/billing/usage-card"
import { ManageSubscriptionCard } from "@/components/billing/manage-subscription-card"
import { PricingCards } from "@/components/billing/pricing-cards"
import { BillingHistoryCard } from "@/components/billing/billing-history-card"
import { UserSubscriptionInfo, BillingHistoryItem } from "@/lib/subscriptions/service"

export default function BillingPage() {
  const searchParams = useSearchParams()
  const success = searchParams.get("success")
  const canceled = searchParams.get("canceled")
  const sessionId = searchParams.get("session_id")
  const planParam = searchParams.get("plan")

  const [subscription, setSubscription] = React.useState<UserSubscriptionInfo | null>(null)
  const [history, setHistory] = React.useState<BillingHistoryItem[]>([])
  const [loading, setLoading] = React.useState(true)
  const [syncing, setSyncing] = React.useState(false)

  const fetchData = React.useCallback(async () => {
    try {
      const res = await fetch("/api/subscription")
      if (res.ok) {
        const data = await res.json()
        setSubscription(data.subscription)
        setHistory(data.billingHistory || [])
      }
    } catch (err) {
      console.error("Failed to fetch subscription data:", err)
    } finally {
      setLoading(false)
    }
  }, [])

  // If user returned from Stripe Checkout with success, trigger immediate sync
  React.useEffect(() => {
    let isMounted = true

    async function handleReturnSync() {
      if (success === "true") {
        setSyncing(true)
        try {
          const res = await fetch("/api/subscription/sync", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ sessionId }),
          })
          if (res.ok && isMounted) {
            // refreshed
          }
        } catch (e) {
          console.error("Error syncing session:", e)
        } finally {
          if (isMounted) {
            setSyncing(false)
            fetchData()
          }
        }
      } else {
        fetchData()
      }
    }

    handleReturnSync()

    return () => {
      isMounted = false
    }
  }, [success, sessionId, fetchData])

  const scrollToPlans = () => {
    const el = document.getElementById("available-plans-section")
    if (el) {
      el.scrollIntoView({ behavior: "smooth" })
    }
  }

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center space-x-3 text-muted-foreground">
        <Loader2 className="size-6 animate-spin text-primary" />
        <span className="text-sm font-medium">Loading billing and subscription info...</span>
      </div>
    )
  }

  return (
    <div className="space-y-8 pb-16 max-w-6xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
        <div>
          <div className="flex items-center gap-2">
            <CreditCard className="size-5 text-primary" />
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Billing & Subscription
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Manage your subscription tier, track daily AI auto-apply quota, and view payment history.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={fetchData}
          className="w-fit text-xs gap-1.5 cursor-pointer font-medium"
        >
          <RefreshCw className="size-3.5" />
          Refresh Status
        </Button>
      </div>

      {/* Stripe Checkout Notification Banners */}
      {success === "true" && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-emerald-700 dark:text-emerald-400 flex items-center justify-between gap-3 animate-in fade-in">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="size-5 shrink-0 text-emerald-500" />
            <div className="space-y-0.5">
              <h4 className="font-bold text-sm">Payment Succeeded!</h4>
              <p className="text-xs opacity-90">
                {syncing
                  ? "Finalizing and activating your new plan with Stripe..."
                  : `Your ${planParam ? planParam.toUpperCase() : "new"
                  } plan is now active. Your daily AI job apply limit has been updated!`}
              </p>
            </div>
          </div>
          {syncing && <Loader2 className="size-4 animate-spin text-emerald-500 shrink-0" />}
        </div>
      )}

      {canceled === "true" && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-amber-700 dark:text-amber-400 flex items-center gap-3 animate-in fade-in">
          <XCircle className="size-5 shrink-0 text-amber-500" />
          <div className="space-y-0.5">
            <h4 className="font-bold text-sm">Checkout Canceled</h4>
            <p className="text-xs opacity-90">
              The payment was canceled. Your subscription plan remains unchanged.
            </p>
          </div>
        </div>
      )}

      {/* 1. Current Plan Section */}
      <section className="space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
          1. Current Plan
        </h2>
        <CurrentPlanCard subscription={subscription} />
      </section>

      {/* 2. Usage Information Section */}
      <section className="space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
          2. Usage Information
        </h2>
        <UsageCard subscription={subscription} />
      </section>

      {/* 3. Manage Subscription Section */}
      <section className="space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
          3. Manage Subscription
        </h2>
        <ManageSubscriptionCard
          subscription={subscription}
          onScrollToPlans={scrollToPlans}
        />
      </section>

      {/* 4. Available Plans Section */}
      <section className="space-y-3 pt-4 border-t border-border/60">
        <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
          4. Available Plans
        </h2>
        <PricingCards
          currentSubscription={subscription}
          onSuccess={fetchData}
        />
      </section>

      {/* Billing & Invoice History */}
      <section className="space-y-3 pt-4 border-t border-border/60">
        <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
          5. Billing History & Invoices
        </h2>
        <BillingHistoryCard history={history} />
      </section>
    </div>
  )
}
