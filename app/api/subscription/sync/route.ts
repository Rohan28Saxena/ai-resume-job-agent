import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { getStripe } from "@/lib/stripe/server"
import { getPlanConfig } from "@/lib/stripe/config"
import { saveSubscriptionData, recordBillingHistory, getUserSubscription } from "@/lib/subscriptions/service"
import type Stripe from "stripe"

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await req.json().catch(() => ({}))
    const sessionId = body.sessionId as string | undefined

    if (sessionId) {
      const stripe = getStripe()
      const session = await stripe.checkout.sessions.retrieve(sessionId, {
        expand: ["subscription"],
      })

      // Verify that this session belongs to the requesting user
      const sessionUserId =
        session.client_reference_id ||
        session.metadata?.userId

      if (sessionUserId && sessionUserId !== user.id) {
        return NextResponse.json({ error: "Session does not match user" }, { status: 403 })
      }

      const planKey = (session.metadata?.plan || "free").toLowerCase() as "free" | "pro" | "unlimited"
      const planConfig = getPlanConfig(planKey)
      const stripeCustomerId = typeof session.customer === "string" ? session.customer : session.customer?.id
      const subObj = session.subscription as Stripe.Subscription | null
      const stripeSubId = subObj ? subObj.id : null

      let currentPeriodStart: string | null = null
      let currentPeriodEnd: string | null = null

      if (subObj) {
        const item = subObj.items?.data?.[0]
        const periodStart = item?.current_period_start || (subObj as unknown as { current_period_start?: number }).current_period_start
        const periodEnd = item?.current_period_end || (subObj as unknown as { current_period_end?: number }).current_period_end

        if (periodStart) currentPeriodStart = new Date(periodStart * 1000).toISOString()
        if (periodEnd) currentPeriodEnd = new Date(periodEnd * 1000).toISOString()
      }

      await saveSubscriptionData({
        userId: user.id,
        stripeCustomerId: stripeCustomerId || null,
        stripeSubscriptionId: stripeSubId || null,
        plan: planKey,
        planName: planConfig.name,
        planLimit: planConfig.limit,
        status: "active",
        paymentStatus: "paid",
        currentPeriodStart,
        currentPeriodEnd,
        cancelAtPeriodEnd: false,
      })

      if (session.amount_total && session.amount_total > 0) {
        await recordBillingHistory({
          userId: user.id,
          stripeInvoiceId: typeof session.invoice === "string" ? session.invoice : null,
          amountPaid: session.amount_total,
          currency: session.currency || "usd",
          status: "paid",
          planName: planConfig.name,
        })
      }
    }

    const updatedSub = await getUserSubscription(user.id)
    return NextResponse.json({ subscription: updatedSub, success: true })
  } catch (error: unknown) {
    console.error("Error in POST /api/subscription/sync:", error)
    const msg = error instanceof Error ? error.message : "Sync failed"
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
