import Stripe from "stripe"

let stripeInstance: Stripe | null = null

export function getStripe(): Stripe {
  if (!stripeInstance) {
    const apiKey = process.env.STRIPE_SECRET_KEY
    if (!apiKey) {
      // In development, provide a helpful fallback warning if user hasn't added STRIPE_SECRET_KEY yet
      console.warn(
        "⚠️ STRIPE_SECRET_KEY is not defined in environment variables. Stripe API calls will fail unless configured."
      )
    }

    stripeInstance = new Stripe(apiKey || "sk_test_placeholder_key_not_set", {
      appInfo: {
        name: "JobBuddy AI - AI Resume & Job Agent",
        version: "0.1.0",
      },
    })
  }

  return stripeInstance
}
