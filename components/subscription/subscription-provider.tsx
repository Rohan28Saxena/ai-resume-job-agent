"use client"

import * as React from "react"
import { UserSubscriptionInfo } from "@/lib/subscriptions/service"
import { UpgradeLimitDialog } from "@/components/jobs/upgrade-limit-dialog"

interface SubscriptionContextType {
  subscription: UserSubscriptionInfo | null
  isLoading: boolean
  error: string | null
  refreshSubscription: () => Promise<void>
  openUpgradeModal: (reason?: string, requiredPlan?: "pro" | "unlimited") => void
}

const SubscriptionContext = React.createContext<SubscriptionContextType>({
  subscription: null,
  isLoading: true,
  error: null,
  refreshSubscription: async () => {},
  openUpgradeModal: () => {},
})

export const useSubscription = () => React.useContext(SubscriptionContext)

interface SubscriptionProviderProps {
  initialSubscription?: UserSubscriptionInfo | null
  children: React.ReactNode
}

export function SubscriptionProvider({
  initialSubscription = null,
  children,
}: SubscriptionProviderProps) {
  const [subscription, setSubscription] = React.useState<UserSubscriptionInfo | null>(
    initialSubscription
  )
  const [isLoading, setIsLoading] = React.useState(!initialSubscription)
  const [error, setError] = React.useState<string | null>(null)

  // Upgrade modal state
  const [modalOpen, setModalOpen] = React.useState(false)
  const [modalReason, setModalReason] = React.useState<string | undefined>()
  const [modalRequiredPlan, setModalRequiredPlan] = React.useState<
    "pro" | "unlimited" | undefined
  >()

  const refreshSubscription = React.useCallback(async () => {
    try {
      setIsLoading(true)
      const res = await fetch("/api/subscription")
      if (res.ok) {
        const data = await res.json()
        setSubscription(data.subscription)
      } else {
        const errJson = await res.json().catch(() => ({}))
        setError(errJson.error || "Failed to load subscription")
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error refreshing subscription"
      setError(msg)
    } finally {
      setIsLoading(false)
    }
  }, [])

  React.useEffect(() => {
    if (!initialSubscription) {
      refreshSubscription()
    }
  }, [initialSubscription, refreshSubscription])

  const openUpgradeModal = React.useCallback(
    (reason?: string, requiredPlan?: "pro" | "unlimited") => {
      setModalReason(reason)
      setModalRequiredPlan(requiredPlan)
      setModalOpen(true)
    },
    []
  )

  return (
    <SubscriptionContext.Provider
      value={{
        subscription,
        isLoading,
        error,
        refreshSubscription,
        openUpgradeModal,
      }}
    >
      {children}
      <UpgradeLimitDialog
        open={modalOpen}
        onOpenChange={setModalOpen}
        reason={modalReason}
        requiredPlan={modalRequiredPlan}
        currentPlan={subscription?.plan || "free"}
        currentUsage={subscription?.daily_usage_count || 0}
        planLimit={subscription?.plan_limit || 5}
      />
    </SubscriptionContext.Provider>
  )
}
