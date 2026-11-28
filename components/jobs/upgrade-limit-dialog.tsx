"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import {
  Sparkles,
  Zap,
  CheckCircle2,
  Lock,
  ArrowRight,
  Loader2,
  X,
  CreditCard,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { PRICING_PLANS } from "@/lib/stripe/config"

interface UpgradeLimitDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  reason?: string
  requiredPlan?: "pro" | "unlimited"
  currentPlan?: string
  currentUsage?: number
  planLimit?: number
}

export function UpgradeLimitDialog({
  open,
  onOpenChange,
  reason,
  requiredPlan,
  currentPlan = "free",
  currentUsage = 5,
  planLimit = 5,
}: UpgradeLimitDialogProps) {
  const router = useRouter()
  const [loadingPlan, setLoadingPlan] = React.useState<string | null>(null)
  const [checkoutError, setCheckoutError] = React.useState<string | null>(null)

  if (!open) return null

  const handleCheckout = async (planId: "pro" | "unlimited") => {
    try {
      setLoadingPlan(planId)
      setCheckoutError(null)

      const res = await fetch("/api/subscription/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: planId }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || "Failed to create checkout session")
      }

      if (data.url) {
        window.location.href = data.url
      } else {
        throw new Error("No checkout URL returned from Stripe")
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error initiating checkout"
      setCheckoutError(msg)
    } finally {
      setLoadingPlan(null)
    }
  }

  const isPro = currentPlan.toLowerCase() === "pro"
  const defaultReason = isPro
    ? `You have reached your daily limit of 25 AI job applies on the Pro Plan. Upgrade to Unlimited for unrestricted job applications!`
    : `You have reached your daily limit of 5 AI job applies on the Free Plan. Upgrade to Pro or Unlimited to continue applying today!`

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-background/80 backdrop-blur-sm transition-opacity"
        onClick={() => onOpenChange(false)}
      />

      {/* Dialog Modal */}
      <div className="relative w-full max-w-2xl rounded-2xl border border-border/80 bg-card p-6 sm:p-8 shadow-2xl transition-all z-10 space-y-6">
        {/* Close Button */}
        <button
          onClick={() => onOpenChange(false)}
          className="absolute right-4 top-4 rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
        >
          <X className="h-4 w-4" />
          <span className="sr-only">Close</span>
        </button>

        {/* Header with Icon */}
        <div className="flex items-start gap-4">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-500">
            <Zap className="h-6 w-6 fill-current" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold tracking-tight text-foreground">
                Daily AI Apply Limit Reached
              </h2>
              <Badge variant="outline" className="text-xs font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30">
                {currentUsage} / {planLimit} Used Today
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {reason || defaultReason}
            </p>
          </div>
        </div>

        {checkoutError && (
          <div className="rounded-lg bg-destructive/10 border border-destructive/20 p-3 text-xs text-destructive">
            {checkoutError}
          </div>
        )}

        {/* Plan Upgrade Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          {/* Pro Card */}
          <div
            className={`relative flex flex-col justify-between rounded-xl border p-5 transition-all ${
              !isPro
                ? "border-primary/50 bg-primary/5 shadow-xs"
                : "border-border/60 bg-muted/30 opacity-70"
            }`}
          >
            {!isPro && (
              <span className="absolute -top-2.5 right-4 rounded-full bg-primary px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary-foreground shadow-xs">
                Popular
              </span>
            )}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-base text-foreground">Pro Plan</h3>
                  <p className="text-xs text-muted-foreground">High volume for active job seekers</p>
                </div>
                <Badge variant="secondary" className="font-semibold text-xs bg-primary/10 text-primary">
                  25 applies/day
                </Badge>
              </div>

              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-black text-foreground">$19</span>
                <span className="text-xs text-muted-foreground">/month</span>
              </div>

              <ul className="space-y-2 text-xs text-muted-foreground">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0" />
                  <span><strong>25 AI applies</strong> per day</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0" />
                  <span>Semantic AI tailored matching</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0" />
                  <span>Real-time platform indexing</span>
                </li>
              </ul>
            </div>

            <div className="pt-4 mt-4 border-t border-border/50">
              <Button
                size="sm"
                className="w-full gap-2 font-semibold text-xs cursor-pointer"
                disabled={isPro || loadingPlan !== null}
                onClick={() => handleCheckout("pro")}
              >
                {loadingPlan === "pro" ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Opening Checkout...
                  </>
                ) : isPro ? (
                  "Current Plan"
                ) : (
                  <>
                    Upgrade to Pro
                    <ArrowRight className="h-3.5 w-3.5" />
                  </>
                )}
              </Button>
            </div>
          </div>

          {/* Unlimited Card */}
          <div className="relative flex flex-col justify-between rounded-xl border border-primary bg-gradient-to-b from-primary/10 via-primary/5 to-transparent p-5 shadow-md">
            <span className="absolute -top-2.5 right-4 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-xs">
              No Limits
            </span>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-base text-foreground">Unlimited Plan</h3>
                  <p className="text-xs text-muted-foreground">Zero constraints, maximum speed</p>
                </div>
                <Badge variant="secondary" className="font-semibold text-xs bg-amber-500/15 text-amber-600 dark:text-amber-400">
                  Unlimited/day
                </Badge>
              </div>

              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-black text-foreground">$49</span>
                <span className="text-xs text-muted-foreground">/month</span>
              </div>

              <ul className="space-y-2 text-xs text-muted-foreground">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0" />
                  <span><strong>Unlimited AI applies</strong> every day</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0" />
                  <span>Instant automated application queue</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0" />
                  <span>Priority VIP 24/7 support</span>
                </li>
              </ul>
            </div>

            <div className="pt-4 mt-4 border-t border-border/50">
              <Button
                size="sm"
                className="w-full gap-2 font-semibold text-xs cursor-pointer bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm"
                disabled={loadingPlan !== null}
                onClick={() => handleCheckout("unlimited")}
              >
                {loadingPlan === "unlimited" ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Opening Checkout...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5" />
                    Get Unlimited
                    <ArrowRight className="h-3.5 w-3.5" />
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>

        {/* Footer info link */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 text-xs text-muted-foreground border-t border-border/60">
          <span className="flex items-center gap-1.5">
            <Lock className="h-3 w-3" />
            Secure payment powered by Stripe. Cancel anytime.
          </span>
          <button
            onClick={() => {
              onOpenChange(false)
              router.push("/dashboard/billing")
            }}
            className="text-primary hover:underline font-medium cursor-pointer flex items-center gap-1"
          >
            <CreditCard className="h-3.5 w-3.5" />
            View all Billing & Plans
          </button>
        </div>
      </div>
    </div>
  )
}
