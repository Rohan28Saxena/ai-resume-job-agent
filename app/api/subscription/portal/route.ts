import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { getStripe } from "@/lib/stripe/server"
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

    const currentSub = await getUserSubscription(user.id)

    if (!currentSub.stripe_customer_id) {
      return NextResponse.json(
        {
          error:
            "No active Stripe billing profile found. You must subscribe to a plan before accessing the billing portal.",
        },
        { status: 400 }
      )
    }

    const stripe = getStripe()
    const origin =
      process.env.NEXT_PUBLIC_APP_URL ||
      req.headers.get("origin") ||
      "http://localhost:3000"

    const portalSession = await stripe.billingPortal.sessions.create({
      customer: currentSub.stripe_customer_id,
      return_url: `${origin}/dashboard/billing`,
    })

    return NextResponse.json({ url: portalSession.url })
  } catch (error: unknown) {
    console.error("Error creating billing portal session:", error)
    const msg = error instanceof Error ? error.message : "Failed to create customer portal session"
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
