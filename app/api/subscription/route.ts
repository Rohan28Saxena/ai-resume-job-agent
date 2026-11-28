import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { getUserSubscription, getBillingHistory } from "@/lib/subscriptions/service"

export async function GET() {
  try {
    const supabase = await createClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const [subscription, billingHistory] = await Promise.all([
      getUserSubscription(user.id),
      getBillingHistory(user.id),
    ])

    return NextResponse.json({
      subscription,
      billingHistory,
    })
  } catch (error: unknown) {
    console.error("Error in GET /api/subscription:", error)
    const msg = error instanceof Error ? error.message : "Internal server error"
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
