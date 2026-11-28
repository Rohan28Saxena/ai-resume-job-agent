import { createClient } from "@/lib/supabase/server"
import { PRICING_PLANS, getPlanConfig } from "@/lib/stripe/config"

export interface UserSubscriptionInfo {
  id?: string
  user_id: string
  plan: "free" | "pro" | "unlimited"
  plan_name: string
  plan_limit: number
  stripe_customer_id: string | null
  stripe_subscription_id: string | null
  status: string
  payment_status: string
  current_period_start: string | null
  current_period_end: string | null
  cancel_at_period_end: boolean
  daily_usage_count: number
  remaining_today: number | "unlimited"
  is_unlimited: boolean
  usage_date: string
}

export interface BillingHistoryItem {
  id: string
  user_id: string
  stripe_invoice_id: string | null
  stripe_payment_intent_id: string | null
  amount_paid: number
  currency: string
  status: string
  plan_name: string
  invoice_pdf: string | null
  hosted_invoice_url: string | null
  period_start: string | null
  period_end: string | null
  paid_at: string
}

// Format YYYY-MM-DD in UTC
export function getTodayDateString(): string {
  const now = new Date()
  return now.toISOString().split("T")[0]
}

/**
 * Get or initialize user subscription record and today's usage count.
 */
export async function getUserSubscription(userId: string): Promise<UserSubscriptionInfo> {
  const supabase = await createClient()
  const today = getTodayDateString()

  // 1. Fetch current subscription
  const { data: subData, error: subError } = await supabase
    .from("subscriptions")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle()

  if (subError) {
    console.error("Error fetching subscription:", subError)
  }

  // 2. Fetch today's usage from user_daily_usage
  const { data: usageData, error: usageError } = await supabase
    .from("user_daily_usage")
    .select("apply_count")
    .eq("user_id", userId)
    .eq("usage_date", today)
    .maybeSingle()

  if (usageError) {
    console.error("Error fetching daily usage:", usageError)
  }

  const todayUsageCount = usageData?.apply_count || 0

  // If no subscription exists yet, create default Free plan
  if (!subData) {
    const freePlan = PRICING_PLANS.free
    const newSub = {
      user_id: userId,
      plan: "free",
      plan_name: freePlan.name,
      plan_limit: freePlan.limit,
      status: "active",
      payment_status: "paid",
      daily_usage_count: todayUsageCount,
      daily_usage_date: today,
    }

    const { data: inserted, error: insertError } = await supabase
      .from("subscriptions")
      .insert(newSub)
      .select()
      .single()

    if (insertError) {
      console.error("Error creating initial subscription:", insertError)
    }

    const effectiveLimit = freePlan.limit
    const remaining = Math.max(0, effectiveLimit - todayUsageCount)

    return {
      id: inserted?.id,
      user_id: userId,
      plan: "free",
      plan_name: freePlan.name,
      plan_limit: effectiveLimit,
      stripe_customer_id: null,
      stripe_subscription_id: null,
      status: "active",
      payment_status: "paid",
      current_period_start: null,
      current_period_end: null,
      cancel_at_period_end: false,
      daily_usage_count: todayUsageCount,
      remaining_today: remaining,
      is_unlimited: false,
      usage_date: today,
    }
  }

  const planType = (subData.plan || "free").toLowerCase() as "free" | "pro" | "unlimited"
  const planConfig = getPlanConfig(planType)
  const isUnlimited = planType === "unlimited" || planConfig.limit === -1
  const planLimit = planConfig.limit

  let remainingToday: number | "unlimited" = "unlimited"
  if (!isUnlimited) {
    remainingToday = Math.max(0, planLimit - todayUsageCount)
  }

  return {
    id: subData.id,
    user_id: userId,
    plan: planType,
    plan_name: subData.plan_name || planConfig.name,
    plan_limit: planLimit,
    stripe_customer_id: subData.stripe_customer_id || null,
    stripe_subscription_id: subData.stripe_subscription_id || null,
    status: subData.status || "active",
    payment_status: subData.payment_status || "paid",
    current_period_start: subData.current_period_start || null,
    current_period_end: subData.current_period_end || null,
    cancel_at_period_end: Boolean(subData.cancel_at_period_end),
    daily_usage_count: todayUsageCount,
    remaining_today: remainingToday,
    is_unlimited: isUnlimited,
    usage_date: today,
  }
}

/**
 * Validate whether user is allowed to perform an AI auto-apply.
 * - Free: Max 5 applies per day. Block with upgrade message.
 * - Pro: Max 25 applies per day. Block with upgrade to Unlimited message.
 * - Unlimited: No daily limit.
 */
export async function validateApplyLimit(userId: string): Promise<{
  allowed: boolean
  reason?: "free_limit_reached" | "pro_limit_reached" | "subscription_inactive"
  message?: string
  plan: "free" | "pro" | "unlimited"
  currentUsage: number
  limit: number | "unlimited"
  remaining: number | "unlimited"
}> {
  const sub = await getUserSubscription(userId)

  if (sub.status !== "active" && sub.status !== "trialing") {
    return {
      allowed: false,
      reason: "subscription_inactive",
      message: `Your subscription status is ${sub.status}. Please update your payment method or reactivate your plan.`,
      plan: sub.plan,
      currentUsage: sub.daily_usage_count,
      limit: sub.is_unlimited ? "unlimited" : sub.plan_limit,
      remaining: sub.remaining_today,
    }
  }

  if (sub.is_unlimited) {
    return {
      allowed: true,
      plan: "unlimited",
      currentUsage: sub.daily_usage_count,
      limit: "unlimited",
      remaining: "unlimited",
    }
  }

  // Free plan check
  if (sub.plan === "free" && sub.daily_usage_count >= 5) {
    return {
      allowed: false,
      reason: "free_limit_reached",
      message:
        "You have reached your daily limit of 5 AI job applies on the Free Plan. Upgrade to Pro (25/day) or Unlimited to keep applying today!",
      plan: "free",
      currentUsage: sub.daily_usage_count,
      limit: 5,
      remaining: 0,
    }
  }

  // Pro plan check
  if (sub.plan === "pro" && sub.daily_usage_count >= 25) {
    return {
      allowed: false,
      reason: "pro_limit_reached",
      message:
        "You have reached your daily limit of 25 AI job applies on the Pro Plan. Upgrade to Unlimited for unrestricted auto-applies!",
      plan: "pro",
      currentUsage: sub.daily_usage_count,
      limit: 25,
      remaining: 0,
    }
  }

  return {
    allowed: true,
    plan: sub.plan,
    currentUsage: sub.daily_usage_count,
    limit: sub.plan_limit,
    remaining: sub.remaining_today,
  }
}

/**
 * Increment daily usage count in database after a successful AI job apply attempt.
 */
export async function incrementDailyUsage(userId: string): Promise<{
  newCount: number
  remaining: number | "unlimited"
}> {
  const supabase = await createClient()
  const today = getTodayDateString()

  // 1. Get or create today's usage row
  const { data: existingUsage } = await supabase
    .from("user_daily_usage")
    .select("id, apply_count")
    .eq("user_id", userId)
    .eq("usage_date", today)
    .maybeSingle()

  const currentCount = existingUsage?.apply_count || 0
  const nextCount = currentCount + 1

  if (existingUsage) {
    await supabase
      .from("user_daily_usage")
      .update({
        apply_count: nextCount,
        updated_at: new Date().toISOString(),
      })
      .eq("id", existingUsage.id)
  } else {
    await supabase.from("user_daily_usage").insert({
      user_id: userId,
      usage_date: today,
      apply_count: nextCount,
    })
  }

  // 2. Also update subscriptions table daily_usage cache
  await supabase
    .from("subscriptions")
    .update({
      daily_usage_count: nextCount,
      daily_usage_date: today,
      updated_at: new Date().toISOString(),
    })
    .eq("user_id", userId)

  const sub = await getUserSubscription(userId)
  return {
    newCount: nextCount,
    remaining: sub.remaining_today,
  }
}

/**
 * Save or update subscription information (e.g. from Stripe Checkout or Webhooks).
 */
export async function saveSubscriptionData(params: {
  userId: string
  stripeCustomerId?: string | null
  stripeSubscriptionId?: string | null
  plan: "free" | "pro" | "unlimited"
  planName?: string
  planLimit?: number
  status?: string
  paymentStatus?: string
  currentPeriodStart?: string | null
  currentPeriodEnd?: string | null
  cancelAtPeriodEnd?: boolean
}) {
  const supabase = await createClient()
  const planConfig = getPlanConfig(params.plan)
  const today = getTodayDateString()

  const payload: Record<string, unknown> = {
    user_id: params.userId,
    plan: params.plan,
    plan_name: params.planName || planConfig.name,
    plan_limit: params.planLimit !== undefined ? params.planLimit : planConfig.limit,
    status: params.status || "active",
    payment_status: params.paymentStatus || "paid",
    updated_at: new Date().toISOString(),
  }

  if (params.stripeCustomerId) payload.stripe_customer_id = params.stripeCustomerId
  if (params.stripeSubscriptionId) payload.stripe_subscription_id = params.stripeSubscriptionId
  if (params.currentPeriodStart) payload.current_period_start = params.currentPeriodStart
  if (params.currentPeriodEnd) payload.current_period_end = params.currentPeriodEnd
  if (params.cancelAtPeriodEnd !== undefined) payload.cancel_at_period_end = params.cancelAtPeriodEnd

  // Upsert subscription
  const { data, error } = await supabase
    .from("subscriptions")
    .upsert(payload, { onConflict: "user_id" })
    .select()
    .single()

  if (error) {
    console.error("Error upserting subscription:", error)
    throw error
  }

  return data
}

/**
 * Record billing history (invoices / charges)
 */
export async function recordBillingHistory(params: {
  userId: string
  stripeInvoiceId?: string | null
  stripePaymentIntentId?: string | null
  amountPaid: number
  currency?: string
  status: string
  planName: string
  invoicePdf?: string | null
  hostedInvoiceUrl?: string | null
  periodStart?: string | null
  periodEnd?: string | null
  paidAt?: string
}) {
  const supabase = await createClient()

  const { data, error } = await supabase.from("billing_history").insert({
    user_id: params.userId,
    stripe_invoice_id: params.stripeInvoiceId || null,
    stripe_payment_intent_id: params.stripePaymentIntentId || null,
    amount_paid: params.amountPaid,
    currency: params.currency || "usd",
    status: params.status,
    plan_name: params.planName,
    invoice_pdf: params.invoicePdf || null,
    hosted_invoice_url: params.hostedInvoiceUrl || null,
    period_start: params.periodStart || null,
    period_end: params.periodEnd || null,
    paid_at: params.paidAt || new Date().toISOString(),
  })

  if (error) {
    console.error("Error recording billing history:", error)
  }

  return data
}

/**
 * Fetch billing history list for user
 */
export async function getBillingHistory(userId: string): Promise<BillingHistoryItem[]> {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from("billing_history")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })

  if (error) {
    console.error("Error fetching billing history:", error)
    return []
  }

  return data || []
}
