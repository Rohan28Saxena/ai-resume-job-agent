import { NextRequest, NextResponse } from "next/server"
import { getStripe } from "@/lib/stripe/server"
import { getPlanConfig } from "@/lib/stripe/config"
import { saveSubscriptionData, recordBillingHistory } from "@/lib/subscriptions/service"
import type Stripe from "stripe"

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text()
    const signature = req.headers.get("stripe-signature")
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET

    const stripe = getStripe()
    let event: Stripe.Event

    if (webhookSecret && signature) {
      try {
        event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret)
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Webhook signature verification failed"
        console.error("⚠️ Stripe webhook signature verification error:", msg)
        return NextResponse.json({ error: msg }, { status: 400 })
      }
    } else {
      // If webhook secret is not configured in local environment, parse JSON payload safely
      try {
        event = JSON.parse(rawBody) as Stripe.Event
      } catch {
        return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 })
      }
    }

    console.log(`🔔 Stripe Webhook received: [${event.type}]`)

    switch (event.type) {
      // 1. Checkout completed
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session
        const userId =
          session.client_reference_id ||
          session.metadata?.userId

        if (!userId) {
          console.warn("⚠️ No userId in checkout session metadata, skipping.")
          break
        }

        const planKey = (session.metadata?.plan || "free").toLowerCase() as "free" | "pro" | "unlimited"
        const planConfig = getPlanConfig(planKey)
        const stripeCustomerId = typeof session.customer === "string" ? session.customer : session.customer?.id
        const stripeSubId =
          typeof session.subscription === "string"
            ? session.subscription
            : (session.subscription as Stripe.Subscription)?.id

        let currentPeriodStart: string | null = null
        let currentPeriodEnd: string | null = null

        if (stripeSubId) {
          try {
            const sub = await stripe.subscriptions.retrieve(stripeSubId)
            const item = sub.items?.data?.[0]
            const periodStart = item?.current_period_start || (sub as unknown as { current_period_start?: number }).current_period_start
            const periodEnd = item?.current_period_end || (sub as unknown as { current_period_end?: number }).current_period_end

            if (periodStart) currentPeriodStart = new Date(periodStart * 1000).toISOString()
            if (periodEnd) currentPeriodEnd = new Date(periodEnd * 1000).toISOString()
          } catch (e) {
            console.error("Error retrieving Stripe subscription details:", e)
          }
        }

        // Save active subscription
        await saveSubscriptionData({
          userId,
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

        // Record billing history if paid
        if (session.amount_total && session.amount_total > 0) {
          await recordBillingHistory({
            userId,
            stripeInvoiceId: typeof session.invoice === "string" ? session.invoice : null,
            amountPaid: session.amount_total,
            currency: session.currency || "usd",
            status: "paid",
            planName: planConfig.name,
          })
        }

        break
      }

      // 2. Subscription updated
      case "customer.subscription.updated": {
        const sub = event.data.object as Stripe.Subscription
        const userId = sub.metadata?.userId

        const item = sub.items?.data?.[0]
        const periodStart = item?.current_period_start || (sub as unknown as { current_period_start?: number }).current_period_start
        const periodEnd = item?.current_period_end || (sub as unknown as { current_period_end?: number }).current_period_end

        const currentPeriodStart = periodStart ? new Date(periodStart * 1000).toISOString() : null
        const currentPeriodEnd = periodEnd ? new Date(periodEnd * 1000).toISOString() : null

        const planKey = (sub.metadata?.plan || "free").toLowerCase() as "free" | "pro" | "unlimited"
        const planConfig = getPlanConfig(planKey)

        if (userId) {
          await saveSubscriptionData({
            userId,
            stripeCustomerId: typeof sub.customer === "string" ? sub.customer : sub.customer.id,
            stripeSubscriptionId: sub.id,
            plan: planKey,
            planName: planConfig.name,
            planLimit: planConfig.limit,
            status: sub.status,
            paymentStatus: sub.status === "active" ? "paid" : "pending",
            currentPeriodStart,
            currentPeriodEnd,
            cancelAtPeriodEnd: sub.cancel_at_period_end,
          })
        }
        break
      }

      // 3. Subscription deleted / canceled
      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription
        const userId = sub.metadata?.userId

        if (userId) {
          const freeConfig = getPlanConfig("free")
          await saveSubscriptionData({
            userId,
            stripeCustomerId: typeof sub.customer === "string" ? sub.customer : sub.customer.id,
            stripeSubscriptionId: null,
            plan: "free",
            planName: freeConfig.name,
            planLimit: freeConfig.limit,
            status: "canceled",
            paymentStatus: "paid",
            cancelAtPeriodEnd: false,
          })
        }
        break
      }

      // 4. Invoice payment succeeded
      case "invoice.payment_succeeded": {
        const invoice = event.data.object as any
        const customerId = typeof invoice.customer === "string" ? invoice.customer : invoice.customer?.id
        const subId = typeof invoice.subscription === "string" ? invoice.subscription : invoice.subscription?.id

        if (subId) {
          try {
            const sub = await stripe.subscriptions.retrieve(subId)
            const userId = sub.metadata?.userId

            if (userId) {
              const planKey = (sub.metadata?.plan || "free").toLowerCase() as "free" | "pro" | "unlimited"
              const planConfig = getPlanConfig(planKey)

              await saveSubscriptionData({
                userId,
                stripeCustomerId: customerId || null,
                stripeSubscriptionId: subId,
                plan: planKey,
                planName: planConfig.name,
                planLimit: planConfig.limit,
                status: "active",
                paymentStatus: "paid",
              })

              await recordBillingHistory({
                userId,
                stripeInvoiceId: invoice.id,
                stripePaymentIntentId:
                  typeof invoice.payment_intent === "string"
                    ? invoice.payment_intent
                    : invoice.payment_intent?.id,
                amountPaid: invoice.amount_paid,
                currency: invoice.currency,
                status: "paid",
                planName: planConfig.name,
                invoicePdf: invoice.invoice_pdf || null,
                hostedInvoiceUrl: invoice.hosted_invoice_url || null,
                periodStart: invoice.period_start ? new Date(invoice.period_start * 1000).toISOString() : null,
                periodEnd: invoice.period_end ? new Date(invoice.period_end * 1000).toISOString() : null,
                paidAt: new Date().toISOString(),
              })
            }
          } catch (e) {
            console.error("Error handling invoice.payment_succeeded:", e)
          }
        }
        break
      }

      // 5. Invoice payment failed
      case "invoice.payment_failed": {
        const invoice = event.data.object as any
        const subId = typeof invoice.subscription === "string" ? invoice.subscription : invoice.subscription?.id

        if (subId) {
          try {
            const sub = await stripe.subscriptions.retrieve(subId)
            const userId = sub.metadata?.userId
            if (userId) {
              await saveSubscriptionData({
                userId,
                plan: "free",
                status: "past_due",
                paymentStatus: "failed",
              })
            }
          } catch (e) {
            console.error("Error handling invoice.payment_failed:", e)
          }
        }
        break
      }

      default:
        console.log(`Unhandled Stripe event type: ${event.type}`)
    }

    return NextResponse.json({ received: true })
  } catch (error: unknown) {
    console.error("Unhandled error in Stripe webhook handler:", error)
    const msg = error instanceof Error ? error.message : "Webhook handler failed"
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
