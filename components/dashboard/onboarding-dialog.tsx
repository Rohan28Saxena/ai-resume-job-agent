"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import {
  UploadCloud,
  FileText,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Briefcase,
  GraduationCap,
  Wrench,
  Loader2,
  X,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { cn } from "@/lib/utils"

interface OnboardingDialogProps {
  isOpen: boolean
  user?: {
    email?: string | null
    name?: string | null
  }
  isClosable?: boolean
  onClose?: () => void
  onComplete?: () => void
}

type StepState = "upload" | "processing" | "success"

export function OnboardingDialog({
  isOpen,
  user,
  isClosable = false,
  onClose,
  onComplete,
}: OnboardingDialogProps) {
  const router = useRouter()
  const [open, setOpen] = React.useState(isOpen)
  const [dragActive, setDragActive] = React.useState(false)
  const [file, setFile] = React.useState<File | null>(null)
  const [step, setStep] = React.useState<StepState>("upload")
  const [processingStage, setProcessingStage] = React.useState<string>(
    "Uploading resume to secure storage..."
  )
  const [progress, setProgress] = React.useState(15)
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null)
  const [parsedSummary, setParsedSummary] = React.useState<{
    fullName?: string
    skillsCount: number
    experienceCount: number
    educationCount: number
  } | null>(null)

  const fileInputRef = React.useRef<HTMLInputElement>(null)

  // Reset dialog state whenever opened
  React.useEffect(() => {
    setOpen(isOpen)
    if (isOpen) {
      setStep("upload")
      setFile(null)
      setProgress(0)
      setErrorMessage(null)
      setParsedSummary(null)
    }
  }, [isOpen])

  // ESC key listener for closable mode
  React.useEffect(() => {
    if (!open || !isClosable) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && step !== "processing") {
        setOpen(false)
        if (onClose) onClose()
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [open, isClosable, step, onClose])

  if (!open) return null

  // Prevent background scroll
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true)
    } else if (e.type === "dragleave") {
      setDragActive(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    setErrorMessage(null)

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSetFile(e.dataTransfer.files[0])
    }
  }

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMessage(null)
    if (e.target.files && e.target.files[0]) {
      validateAndSetFile(e.target.files[0])
    }
  }

  const validateAndSetFile = (selectedFile: File) => {
    const validTypes = [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/msword",
      "text/plain",
    ]
    const validExtensions = [".pdf", ".docx", ".doc", ".txt"]
    const hasValidExt = validExtensions.some((ext) =>
      selectedFile.name.toLowerCase().endsWith(ext)
    )

    if (!validTypes.includes(selectedFile.type) && !hasValidExt) {
      setErrorMessage("Please select a PDF, DOCX, or TXT file.")
      return
    }

    if (selectedFile.size > 10 * 1024 * 1024) {
      setErrorMessage("File exceeds 10MB maximum size limit.")
      return
    }

    setFile(selectedFile)
  }

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
  }

  const handleUploadAndParse = async () => {
    if (!file) return

    setErrorMessage(null)
    setStep("processing")
    setProgress(20)
    setProcessingStage("Uploading resume to secure Supabase storage...")

    try {
      const formData = new FormData()
      formData.append("file", file)

      // Animate progress states
      const timer1 = setTimeout(() => {
        setProgress(45)
        setProcessingStage("Extracting text and document structure...")
      }, 700)

      const timer2 = setTimeout(() => {
        setProgress(75)
        setProcessingStage("AI parsing profile, work experience & skills...")
      }, 1600)

      const res = await fetch("/api/resume/upload-and-parse", {
        method: "POST",
        body: formData,
      })

      clearTimeout(timer1)
      clearTimeout(timer2)

      const data = await res.json()

      if (!res.ok || data.error) {
        throw new Error(data.error || "Failed to parse resume.")
      }

      setProgress(100)
      setProcessingStage("Profile automatically populated!")

      const profile = data.profile || {}
      setParsedSummary({
        fullName: profile.full_name || file.name,
        skillsCount: Array.isArray(profile.skills) ? profile.skills.length : 0,
        experienceCount: Array.isArray(profile.experience) ? profile.experience.length : 0,
        educationCount: Array.isArray(profile.education) ? profile.education.length : 0,
      })

      setTimeout(() => {
        setStep("success")
      }, 600)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Something went wrong while processing your resume."
      setErrorMessage(message)
      setStep("upload")
    }
  }

  const handleFinishAndNavigate = (destination: string) => {
    setOpen(false)
    if (onComplete) onComplete()
    if (onClose) onClose()
    router.push(destination)
    router.refresh()
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={() => {
        if (isClosable && step !== "processing") {
          setOpen(false)
          if (onClose) onClose()
        }
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-md animate-in fade-in-0 duration-200"
    >
      <div
        className="relative w-full max-w-xl overflow-hidden rounded-2xl border bg-card p-6 md:p-8 shadow-2xl transition-all"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button when dialog is opened as re-upload */}
        {isClosable && step !== "processing" && (
          <button
            type="button"
            onClick={() => {
              setOpen(false)
              if (onClose) onClose()
            }}
            className="absolute top-4 right-4 z-10 rounded-full p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer"
            title="Close dialog"
          >
            <X className="size-4" />
          </button>
        )}

        {/* Subtle decorative glow */}
        <div className="absolute -right-20 -top-20 size-60 rounded-full bg-primary/10 blur-3xl pointer-events-none" />
        <div className="absolute -left-20 -bottom-20 size-60 rounded-full bg-primary/5 blur-3xl pointer-events-none" />

        {/* Header badge & title */}
        <div className="relative space-y-2 text-center pb-2">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
            <Sparkles className="size-3.5" />
            <span>JobBuddy AI Resume Studio</span>
          </div>

          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            {step === "success"
              ? "Profile Updated Successfully!"
              : isClosable
              ? "Upload New Resume Version"
              : "Upload Your Resume to Get Started"}
          </h2>

          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            {step === "success"
              ? "We've extracted your professional credentials and automatically synchronized your profile."
              : isClosable
              ? "Upload your updated resume. Our AI parser will extract the new details and update your active candidate profile."
              : "To personalize your automated job matching and AI application agent, please upload your latest resume before continuing."}
          </p>
        </div>

        {/* Error Alert */}
        {errorMessage && (
          <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
            <AlertCircle className="size-4 shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-semibold">Upload Notice</p>
              <p className="opacity-90">{errorMessage}</p>
            </div>
            <button
              onClick={() => setErrorMessage(null)}
              className="text-destructive/70 hover:text-destructive cursor-pointer"
            >
              <X className="size-3.5" />
            </button>
          </div>
        )}

        {/* Step 1: Upload Dropzone */}
        {step === "upload" && (
          <div className="mt-6 space-y-5">
            <div
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={cn(
                "group relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 text-center cursor-pointer transition-all duration-200",
                dragActive
                  ? "border-primary bg-primary/5 scale-[1.01]"
                  : "border-muted-foreground/25 hover:border-primary/60 hover:bg-muted/40",
                file ? "border-primary/70 bg-primary/5" : ""
              )}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,.doc,.txt"
                onChange={handleFileInput}
                className="hidden"
              />

              {file ? (
                <div className="flex flex-col items-center gap-3">
                  <div className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary shadow-sm ring-1 ring-primary/20">
                    <FileText className="size-7" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-foreground max-w-[280px] sm:max-w-sm truncate">
                      {file.name}
                    </p>
                    <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
                      <Badge variant="secondary" className="text-[10px] uppercase font-mono">
                        {file.name.split(".").pop()}
                      </Badge>
                      <span>{formatFileSize(file.size)}</span>
                    </div>
                  </div>
                  <span className="text-xs text-primary font-medium hover:underline mt-1">
                    Click or drag another file to replace
                  </span>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-3">
                  <div className="flex size-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                    <UploadCloud className="size-7" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-foreground">
                      Drag & drop your resume here, or{" "}
                      <span className="text-primary underline-offset-4 hover:underline">
                        browse file
                      </span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Supports PDF, DOCX, or TXT (Max 10MB)
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Privacy notice */}
            <div className="flex items-center justify-between text-xs text-muted-foreground pt-1 px-1">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="size-4 text-emerald-500" />
                <span>Encrypted & stored privately in Supabase</span>
              </span>
              <span className="text-[11px] font-medium text-primary">
                AI extraction with Google Gemini
              </span>
            </div>

            {/* Action Button */}
            <Button
              onClick={handleUploadAndParse}
              disabled={!file}
              size="lg"
              className="w-full gap-2 font-semibold shadow-md"
            >
              <Sparkles className="size-4" />
              <span>Upload & Parse Resume</span>
            </Button>
          </div>
        )}

        {/* Step 2: Processing Live State */}
        {step === "processing" && (
          <div className="mt-8 space-y-6 py-6 text-center">
            <div className="relative mx-auto flex size-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Loader2 className="size-8 animate-spin" />
            </div>

            <div className="space-y-2">
              <p className="text-base font-semibold text-foreground">
                Analyzing Your Resume...
              </p>
              <p className="text-xs text-muted-foreground animate-pulse">
                {processingStage}
              </p>
            </div>

            <div className="space-y-2 max-w-sm mx-auto">
              <Progress value={progress} className="h-2" />
              <div className="flex justify-between text-[11px] text-muted-foreground font-mono">
                <span>Parsing resume</span>
                <span>{progress}%</span>
              </div>
            </div>

            <div className="rounded-xl border bg-muted/30 p-4 text-left space-y-2 text-xs">
              <div className="flex items-center gap-2 text-muted-foreground">
                <CheckCircle2
                  className={cn(
                    "size-3.5",
                    progress >= 20 ? "text-emerald-500" : "text-muted-foreground/40"
                  )}
                />
                <span>Uploading file to Supabase storage</span>
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <CheckCircle2
                  className={cn(
                    "size-3.5",
                    progress >= 45 ? "text-emerald-500" : "text-muted-foreground/40"
                  )}
                />
                <span>Extracting full text and layout sections</span>
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <CheckCircle2
                  className={cn(
                    "size-3.5",
                    progress >= 75 ? "text-emerald-500" : "text-muted-foreground/40"
                  )}
                />
                <span>AI parsing summary, skills, experience & education</span>
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <CheckCircle2
                  className={cn(
                    "size-3.5",
                    progress >= 100 ? "text-emerald-500" : "text-muted-foreground/40"
                  )}
                />
                <span>Auto-populating your editable Profile</span>
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Success Screen */}
        {step === "success" && (
          <div className="mt-6 space-y-6">
            <div className="flex flex-col items-center justify-center gap-3 text-center py-2">
              <div className="flex size-14 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 ring-8 ring-emerald-500/5">
                <CheckCircle2 className="size-8" />
              </div>

              <div>
                <p className="text-base font-semibold text-foreground">
                  Resume processed for{" "}
                  <span className="text-primary font-bold">
                    {parsedSummary?.fullName || user?.name || "Candidate"}
                  </span>
                </p>
                <p className="text-xs text-muted-foreground">
                  Your profile has been populated with the extracted credentials.
                </p>
              </div>
            </div>

            {/* Extracted stats breakdown */}
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl border bg-muted/40 p-3 text-center space-y-1">
                <div className="flex items-center justify-center text-primary">
                  <Wrench className="size-4" />
                </div>
                <div className="text-lg font-bold text-foreground">
                  {parsedSummary?.skillsCount || 0}
                </div>
                <div className="text-[11px] text-muted-foreground">Skills Found</div>
              </div>

              <div className="rounded-xl border bg-muted/40 p-3 text-center space-y-1">
                <div className="flex items-center justify-center text-primary">
                  <Briefcase className="size-4" />
                </div>
                <div className="text-lg font-bold text-foreground">
                  {parsedSummary?.experienceCount || 0}
                </div>
                <div className="text-[11px] text-muted-foreground">Jobs & Roles</div>
              </div>

              <div className="rounded-xl border bg-muted/40 p-3 text-center space-y-1">
                <div className="flex items-center justify-center text-primary">
                  <GraduationCap className="size-4" />
                </div>
                <div className="text-lg font-bold text-foreground">
                  {parsedSummary?.educationCount || 0}
                </div>
                <div className="text-[11px] text-muted-foreground">Degrees/Edu</div>
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => handleFinishAndNavigate("/dashboard")}
              >
                Go to Dashboard
              </Button>
              <Button
                className="flex-1 gap-2 font-semibold shadow-md"
                onClick={() => handleFinishAndNavigate("/dashboard/profile")}
              >
                <span>Review & Edit Profile</span>
                <ArrowRight className="size-4" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
