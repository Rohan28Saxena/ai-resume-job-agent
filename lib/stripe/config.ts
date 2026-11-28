export interface PricingPlan {
  id: "free" | "pro" | "unlimited"
  name: string
  description: string
  price: number // in USD
  interval: "month" | "year"
  limit: number // max applies per day, -1 for unlimited
  popular?: boolean
  features: string[]
}

export const PRICING_PLANS: Record<"free" | "pro" | "unlimited", PricingPlan> = {
  free: {
    id: "free",
    name: "Free",
    description: "Ideal for exploring the platform and testing AI-assisted job hunting.",
    price: 0,
    interval: "month",
    limit: 5,
    features: [
      "Up to 5 AI job applies per day",
      "Greenhouse, Lever, Workable & Wellfound",
      "AI resume parser & profile matching",
      "Standard application tracking",
      "Community support",
    ],
  },
  pro: {
    id: "pro",
    name: "Pro",
    description: "Accelerate your job hunt with increased daily AI applications.",
    price: 19,
    interval: "month",
    limit: 25,
    popular: true,
    features: [
      "Up to 25 AI job applies per day",
      "All job boards & real-time discovery",
      "Deep semantic AI resume tailoring",
      "Automated application submission",
      "Standard priority email support",
    ],
  },
  unlimited: {
    id: "unlimited",
    name: "Unlimited",
    description: "Maximum velocity for serious job seekers without daily barriers.",
    price: 49,
    interval: "month",
    limit: -1, // Unlimited
    features: [
      "Unlimited AI job applies per day",
      "All job boards + automated crawler queue",
      "Priority AI worker execution",
      "Custom tailored cover letters & responses",
      "Dedicated 24/7 VIP priority support",
    ],
  },
}

export function getPlanConfig(planId: string | null | undefined): PricingPlan {
  if (!planId) return PRICING_PLANS.free
  const normalized = planId.toLowerCase()
  if (normalized === "pro") return PRICING_PLANS.pro
  if (normalized === "unlimited") return PRICING_PLANS.unlimited
  return PRICING_PLANS.free
}
