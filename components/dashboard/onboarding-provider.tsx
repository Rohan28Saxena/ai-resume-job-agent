"use client"

import * as React from "react"
import { OnboardingDialog } from "./onboarding-dialog"

interface OnboardingProviderProps {
  initialNeedsOnboarding: boolean
  user?: {
    email?: string | null
    name?: string | null
    avatarUrl?: string | null
  }
  children: React.ReactNode
}

interface OnboardingContextType {
  openUploadModal: (onSuccess?: () => void) => void
}

const OnboardingContext = React.createContext<OnboardingContextType>({
  openUploadModal: () => {},
})

export const useOnboarding = () => React.useContext(OnboardingContext)

export function OnboardingProvider({
  initialNeedsOnboarding,
  user,
  children,
}: OnboardingProviderProps) {
  const [showOnboarding, setShowOnboarding] = React.useState(initialNeedsOnboarding)
  const [isManualTrigger, setIsManualTrigger] = React.useState(false)
  const callbackRef = React.useRef<(() => void) | undefined>(undefined)

  const openUploadModal = React.useCallback((onSuccess?: () => void) => {
    callbackRef.current = onSuccess
    setIsManualTrigger(true)
    setShowOnboarding(true)
  }, [])

  const handleClose = React.useCallback(() => {
    setShowOnboarding(false)
    setIsManualTrigger(false)
  }, [])

  const handleComplete = React.useCallback(() => {
    setShowOnboarding(false)
    setIsManualTrigger(false)
    if (callbackRef.current) {
      callbackRef.current()
      callbackRef.current = undefined
    }
  }, [])

  return (
    <OnboardingContext.Provider value={{ openUploadModal }}>
      {children}
      <OnboardingDialog
        isOpen={showOnboarding}
        user={user}
        isClosable={!initialNeedsOnboarding || isManualTrigger}
        onClose={handleClose}
        onComplete={handleComplete}
      />
    </OnboardingContext.Provider>
  )
}
