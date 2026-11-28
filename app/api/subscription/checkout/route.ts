import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { getStripe } from "@/lib/stripe/server"
import { getPlanConfig, PRICING_PLANS } from "@/lib/stripe/config"
import { getUserSubscription } from "@/lib/subscriptions/service"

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
    const planId = (body.plan || "").toLowerCase() as "pro" | "unlimited"

    if (planId !== "pro" && planId !== "unlimited") {
      return NextResponse.json(
        { error: "Invalid plan selected. Paid plans available: pro, unlimited" },
        { status: 400 }
      )
    }

    const planConfig = PRICING_PLANS[planId]
    if (!planConfig) {
      return NextResponse.json({ error: "Plan configuration not found" }, { status: 404 })
    }

    const currentSub = await getUserSubscription(user.id)
    const stripe = getStripe()

    // 1. Get or create Stripe customer
    let stripeCustomerId = currentSub.stripe_customer_id

    if (!stripeCustomerId) {
      // Check if customer with this email already exists on Stripe
      const existingCustomers = await stripe.customers.list({
        email: user.email,
        limit: 1,
      })

      if (existingCustomers.data.length > 0) {
        stripeCustomerId = existingCustomers.data[0].id
      } else {
        const customer = await stripe.customers.create({
          email: user.email,
          name: user.user_metadata?.full_name || undefined,
          metadata: {
            userId: user.id,
          },
        })
        stripeCustomerId = customer.id
      }

      // Update customer ID in DB
      await supabase
        .from("subscriptions")
        .update({ stripe_customer_id: stripeCustomerId })
        .eq("user_id", user.id)
    }

    // 2. Resolve origin for redirect URLs
    const origin =
      process.env.NEXT_PUBLIC_APP_URL ||
      req.headers.get("origin") ||
      "http://localhost:3000"

    // 3. Create Stripe Checkout session without hardcoded price IDs
    // Dynamic price_data creates recurring line items seamlessly
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer: stripeCustomerId,
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: `${planConfig.name} Plan - Subscription`,
              description: `${planConfig.description} (Daily limit: ${
                planConfig.limit === -1 ? "Unlimited" : `${planConfig.limit} applies/day`
              })`,
              metadata: {
                plan: planConfig.id,
                limit: String(planConfig.limit),
              },
            },
            unit_amount: planConfig.price * 100, // Price in cents ($19 -> 1900, $49 -> 4900)
            recurring: {
              interval: planConfig.interval,
            },
          },
          quantity: 1,
        },
      ],
      client_reference_id: user.id,
      metadata: {
        userId: user.id,
        plan: planConfig.id,
        planName: planConfig.name,
        limit: String(planConfig.limit),
      },
      subscription_data: {
        metadata: {
          userId: user.id,
          plan: planConfig.id,
          planName: planConfig.name,
          limit: String(planConfig.limit),
        },
      },
      success_url: `${origin}/dashboard/billing?success=true&session_id={CHECKOUT_SESSION_ID}&plan=${planConfig.id}`,
      cancel_url: `${origin}/dashboard/billing?canceled=true`,
      allow_promotion_codes: true,
      billing_address_collection: "auto",
    })

    return NextResponse.json({
      url: session.url,
      sessionId: session.id,
    })
  } catch (error: unknown) {
    console.error("Error creating checkout session:", error)
    const msg = error instanceof Error ? error.message : "Failed to create checkout session"
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
