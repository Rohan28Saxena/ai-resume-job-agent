import * as React from "react"
import { redirect } from "next/navigation"
import { cookies } from "next/headers"
import { createClient } from "@/lib/supabase/server"
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar"
import { AppSidebar } from "@/components/dashboard/app-sidebar"
import { DashboardHeader } from "@/components/dashboard/dashboard-header"
import { OnboardingProvider } from "@/components/dashboard/onboarding-provider"
import { SubscriptionProvider } from "@/components/subscription/subscription-provider"
import { getUserSubscription } from "@/lib/subscriptions/service"

export const instant = false

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()

  // Validate server-side session
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    redirect("/login?redirectTo=/dashboard")
  }

  // Pre-fetch profile & subscription info
  const [profileRes, subscriptionData] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name, avatar_url, onboarding_completed, has_uploaded_resume")
      .eq("id", user.id)
      .single(),
    getUserSubscription(user.id).catch(() => null),
  ])

  const profile = profileRes.data

  const { count: resumeCount } = await supabase
    .from("resumes")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)

  const needsOnboarding =
    !profile?.onboarding_completed &&
    !profile?.has_uploaded_resume &&
    (!resumeCount || resumeCount === 0)

  const displayName =
    profile?.full_name ||
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    user.email?.split("@")[0] ||
    "User"

  const avatarUrl =
    profile?.avatar_url ||
    user.user_metadata?.avatar_url ||
    user.user_metadata?.picture ||
    null

  const userData = {
    email: user.email,
    name: displayName,
    avatarUrl,
  }

  // Restore sidebar expanded/collapsed state from cookies
  const cookieStore = await cookies()
  const sidebarCookie = cookieStore.get("sidebar_state")?.value
  // Default to expanded unless explicit cookie set to "false"
  const defaultOpen = sidebarCookie !== "false"

  return (
    <SubscriptionProvider initialSubscription={subscriptionData}>
      <SidebarProvider defaultOpen={defaultOpen}>
        <OnboardingProvider initialNeedsOnboarding={needsOnboarding} user={userData}>
          <AppSidebar user={userData} />
          <SidebarInset className="min-h-screen bg-muted/20">
            <DashboardHeader user={userData} />
            <main className="flex-1 p-4 md:p-6 lg:p-8 overflow-y-auto">
              {children}
            </main>
          </SidebarInset>
        </OnboardingProvider>
      </SidebarProvider>
    </SubscriptionProvider>
  )
}


