"use client"

import * as React from "react"
import {
  CheckCircle2,
  Sparkles,
  ArrowRight,
  Loader2,
  Zap,
  ShieldCheck,
  AlertCircle,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { PRICING_PLANS, PricingPlan } from "@/lib/stripe/config"
import { UserSubscriptionInfo } from "@/lib/subscriptions/service"

interface PricingCardsProps {
  currentSubscription: UserSubscriptionInfo | null
  onSuccess?: () => void
}

export function PricingCards({ currentSubscription, onSuccess }: PricingCardsProps) {
  const [loadingPlan, setLoadingPlan] = React.useState<string | null>(null)
  const [error, setError] = React.useState<string | null>(null)

  const activePlanId = (currentSubscription?.plan || "free").toLowerCase()

  const handleSelectPlan = async (plan: PricingPlan) => {
    // If it's already the current active plan, do nothing
    if (plan.id === activePlanId) return

    // If selecting free plan, user is already free or needs to cancel via portal
    if (plan.id === "free") {
      return
    }

    try {
      setLoadingPlan(plan.id)
      setError(null)

      const res = await fetch("/api/subscription/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: plan.id }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || "Failed to initiate subscription checkout")
      }

      if (data.url) {
        window.location.href = data.url
      } else {
        throw new Error("No checkout URL returned from payment server")
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error initiating checkout"
      setError(msg)
    } finally {
      setLoadingPlan(null)
    }
  }

  const plansList: PricingPlan[] = [
    PRICING_PLANS.free,
    PRICING_PLANS.pro,
    PRICING_PLANS.unlimited,
  ]

  return (
    <div className="space-y-6" id="available-plans-section">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <Sparkles className="size-5 text-primary" />
          <h3 className="text-xl font-bold tracking-tight text-foreground">
            Available Subscription Plans
          </h3>
        </div>
        <p className="text-xs text-muted-foreground">
          Choose the right plan for your job application velocity. Upgrade or downgrade anytime.
        </p>
      </div>

      {error && (
        <div className="rounded-xl bg-destructive/10 border border-destructive/20 p-4 text-xs text-destructive flex items-center gap-2">
          <AlertCircle className="size-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Pricing Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
        {plansList.map((plan) => {
          const isCurrent = plan.id === activePlanId
          const isPopular = Boolean(plan.popular)
          const isUnlimited = plan.id === "unlimited"

          return (
            <div
              key={plan.id}
              className={`relative flex flex-col justify-between rounded-2xl border transition-all duration-200 p-6 ${
                isCurrent
                  ? "border-primary/60 bg-primary/5 ring-1 ring-primary/30 shadow-md"
                  : isPopular
                  ? "border-primary/80 bg-card shadow-lg hover:border-primary hover:shadow-xl"
                  : "border-border/70 bg-card shadow-sm hover:border-border hover:shadow-md"
              }`}
            >
              {/* Badge for Popular or Current */}
              {isCurrent ? (
                <span className="absolute -top-3 left-6 rounded-full bg-primary px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary-foreground shadow-sm">
                  Active Plan
                </span>
              ) : isPopular ? (
                <span className="absolute -top-3 left-6 rounded-full bg-primary px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary-foreground shadow-sm">
                  Most Popular
                </span>
              ) : isUnlimited ? (
                <span className="absolute -top-3 left-6 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-sm">
                  Zero Limits
                </span>
              ) : null}

              <div className="space-y-5">
                {/* Header */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-lg text-foreground">{plan.name}</h4>
                    <Badge
                      variant="secondary"
                      className={`text-[11px] font-semibold ${
                        isUnlimited
                          ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                          : "bg-primary/10 text-primary"
                      }`}
                    >
                      {plan.limit === -1 ? "Unlimited / day" : `${plan.limit} applies / day`}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground min-h-[36px] leading-relaxed">
                    {plan.description}
                  </p>
                </div>

                {/* Price */}
                <div className="flex items-baseline gap-1 py-1 border-y border-border/50">
                  <span className="text-3xl font-black text-foreground font-mono">
                    ${plan.price}
                  </span>
                  <span className="text-xs text-muted-foreground font-medium">
                    /{plan.interval}
                  </span>
                </div>

                {/* Features List */}
                <div className="space-y-2.5 pt-1">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    What&apos;s Included:
                  </span>
                  <ul className="space-y-2 text-xs text-foreground/80">
                    {plan.features.map((feature, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle2 className="size-3.5 text-primary shrink-0 mt-0.5" />
                        <span className="leading-tight">{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Action Button */}
              <div className="pt-6 mt-6 border-t border-border/50">
                {isCurrent ? (
                  <Button
                    variant="outline"
                    className="w-full text-xs font-semibold cursor-default border-primary/40 text-primary bg-primary/10"
                    disabled
                  >
                    <CheckCircle2 className="mr-1.5 size-3.5" />
                    Current Plan
                  </Button>
                ) : plan.id === "free" ? (
                  <Button
                    variant="outline"
                    className="w-full text-xs font-medium cursor-pointer"
                    disabled={isCurrent}
                  >
                    Free Tier
                  </Button>
                ) : (
                  <Button
                    className={`w-full text-xs font-semibold cursor-pointer gap-2 ${
                      isPopular
                        ? "bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm"
                        : ""
                    }`}
                    disabled={loadingPlan !== null}
                    onClick={() => handleSelectPlan(plan)}
                  >
                    {loadingPlan === plan.id ? (
                      <>
                        <Loader2 className="size-3.5 animate-spin" />
                        Connecting to Stripe...
                      </>
                    ) : (
                      <>
                        {activePlanId === "free" ? `Upgrade to ${plan.name}` : `Switch to ${plan.name}`}
                        <ArrowRight className="size-3.5" />
                      </>
                    )}
                  </Button>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
