"use client"

import * as React from "react"
import {
  FileText,
  UploadCloud,
  Download,
  Trash2,
  Sparkles,
  CheckCircle2,
  Eye,
  RefreshCw,
  Loader2,
  Calendar,
  HardDrive,
  Briefcase,
  GraduationCap,
  Wrench,
  AlertCircle,
  ExternalLink,
  X,
  FileCheck,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Separator } from "@/components/ui/separator"
import { ResumeRecord, ParsedResumeData } from "@/lib/resume/types"
import { cn } from "@/lib/utils"

export default function ResumePage() {
  const [resumes, setResumes] = React.useState<ResumeRecord[]>([])
  const [loading, setLoading] = React.useState(true)
  const [uploading, setUploading] = React.useState(false)
  const [uploadProgress, setUploadProgress] = React.useState(0)
  const [uploadStage, setUploadStage] = React.useState("")
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null)
  const [actionSuccess, setActionSuccess] = React.useState<string | null>(null)

  // Selected resume for detailed inspection modal
  const [inspectResume, setInspectResume] = React.useState<ResumeRecord | null>(null)

  const fileInputRef = React.useRef<HTMLInputElement>(null)

  // Fetch list of resumes
  const fetchResumes = React.useCallback(async () => {
    try {
      setLoading(true)
      const res = await fetch("/api/resume")
      if (!res.ok) throw new Error("Failed to load resumes.")
      const data = await res.json()
      setResumes(data.resumes || [])
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error fetching resumes"
      setErrorMessage(msg)
    } finally {
      setLoading(false)
    }
  }, [])

  React.useEffect(() => {
    fetchResumes()
  }, [fetchResumes])

  // Handle file upload & parse
  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setErrorMessage(null)
    setActionSuccess(null)
    setUploading(true)
    setUploadProgress(20)
    setUploadStage("Uploading to Supabase storage...")

    try {
      const formData = new FormData()
      formData.append("file", file)

      const timer1 = setTimeout(() => {
        setUploadProgress(50)
        setUploadStage("Extracting text and structure...")
      }, 700)

      const timer2 = setTimeout(() => {
        setUploadProgress(80)
        setUploadStage("AI parsing and updating database...")
      }, 1600)

      const res = await fetch("/api/resume/upload-and-parse", {
        method: "POST",
        body: formData,
      })

      clearTimeout(timer1)
      clearTimeout(timer2)

      const data = await res.json()

      if (!res.ok || data.error) {
        throw new Error(data.error || "Upload failed.")
      }

      setUploadProgress(100)
      setUploadStage("Completed!")
      setActionSuccess(`"${file.name}" uploaded and parsed successfully!`)

      // Refresh list
      await fetchResumes()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error uploading resume"
      setErrorMessage(msg)
    } finally {
      setUploading(false)
      setUploadProgress(0)
      if (fileInputRef.current) fileInputRef.current.value = ""
    }
  }

  // Handle Download
  const handleDownload = async (resume: ResumeRecord) => {
    try {
      const res = await fetch(`/api/resume/${resume.id}`)
      if (!res.ok) throw new Error("Could not retrieve download link.")
      const data = await res.json()
      if (data.downloadUrl) {
        window.open(data.downloadUrl, "_blank")
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error downloading resume"
      setErrorMessage(msg)
    }
  }

  // Handle Re-apply to Profile
  const handleApplyToProfile = async (resume: ResumeRecord) => {
    try {
      const res = await fetch(`/api/resume/${resume.id}`, { method: "POST" })
      if (!res.ok) throw new Error("Failed to apply resume to profile.")
      setActionSuccess(`Profile updated with data from "${resume.file_name}"!`)
      setTimeout(() => setActionSuccess(null), 4000)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error applying resume"
      setErrorMessage(msg)
    }
  }

  // Handle Delete
  const handleDelete = async (resume: ResumeRecord) => {
    if (!confirm(`Are you sure you want to delete "${resume.file_name}"?`)) return

    try {
      const res = await fetch(`/api/resume/${resume.id}`, { method: "DELETE" })
      if (!res.ok) throw new Error("Failed to delete resume.")
      setActionSuccess(`"${resume.file_name}" deleted.`)
      setResumes(resumes.filter((r) => r.id !== resume.id))
      setTimeout(() => setActionSuccess(null), 3000)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error deleting resume"
      setErrorMessage(msg)
    }
  }

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return "0 KB"
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
  }

  const formatDate = (isoString?: string) => {
    if (!isoString) return ""
    try {
      const d = new Date(isoString)
      return d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    } catch {
      return isoString
    }
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border bg-card p-6 shadow-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              Resume Vault & Studio
            </h1>
            <Badge variant="outline" className="border-primary/30 text-primary bg-primary/10 text-[11px] gap-1">
              <Sparkles className="size-3" />
              AI-Parsed
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Manage your uploaded resumes, preview extracted structures, and keep your job applications up-to-date.
          </p>
        </div>

        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,.doc,.txt"
            onChange={handleUploadFile}
            className="hidden"
          />
          <Button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="gap-2 font-semibold shadow-sm w-full sm:w-auto"
          >
            {uploading ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <UploadCloud className="size-4" />
            )}
            <span>{uploading ? "Processing..." : "Upload New Resume"}</span>
          </Button>
        </div>
      </div>

      {/* Progress Card during active upload */}
      {uploading && (
        <Card className="border-primary/40 bg-primary/5 p-4 animate-in fade-in-0">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-primary flex items-center gap-2">
                <Loader2 className="size-3.5 animate-spin" />
                {uploadStage}
              </span>
              <span className="text-muted-foreground font-mono">{uploadProgress}%</span>
            </div>
            <Progress value={uploadProgress} className="h-1.5" />
          </div>
        </Card>
      )}

      {/* Feedback Alerts */}
      {actionSuccess && (
        <div className="flex items-center gap-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30 px-3.5 py-2.5 text-xs text-emerald-700 dark:text-emerald-300 animate-in fade-in-0">
          <CheckCircle2 className="size-4 shrink-0" />
          <span>{actionSuccess}</span>
        </div>
      )}

      {errorMessage && (
        <div className="flex items-center justify-between gap-2 rounded-lg bg-destructive/10 border border-destructive/30 px-3.5 py-2.5 text-xs text-destructive animate-in fade-in-0">
          <div className="flex items-center gap-2">
            <AlertCircle className="size-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button onClick={() => setErrorMessage(null)}>
            <X className="size-3.5" />
          </button>
        </div>
      )}

      {/* Main Resumes List */}
      <Card>
        <CardHeader className="pb-3 border-b">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <FileText className="size-4 text-primary" />
                <span>Uploaded Resumes ({resumes.length})</span>
              </CardTitle>
              <CardDescription>
                Resumes stored in your Supabase storage and indexed for AI candidate profiling.
              </CardDescription>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={fetchResumes}
              disabled={loading}
              className="gap-1.5 text-xs text-muted-foreground hover:text-foreground h-8"
            >
              <RefreshCw className={cn("size-3.5", loading && "animate-spin")} />
              <span>Refresh</span>
            </Button>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12 gap-2 text-muted-foreground">
              <Loader2 className="size-6 animate-spin text-primary" />
              <p className="text-xs">Loading resumes from storage...</p>
            </div>
          ) : resumes.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 px-4 text-center space-y-3">
              <div className="flex size-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                <FileText className="size-7" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-foreground">No resumes uploaded yet</p>
                <p className="text-xs text-muted-foreground max-w-sm">
                  Upload your first resume in PDF, DOCX, or TXT format to automatically populate your profile and start applying.
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                className="gap-2 mt-2"
              >
                <UploadCloud className="size-4" />
                <span>Upload First Resume</span>
              </Button>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {resumes.map((resume, idx) => {
                const parsed = resume.parsed_data as ParsedResumeData | null
                const skillsCount = parsed?.skills?.length || 0
                const expCount = parsed?.experience?.length || 0
                const eduCount = parsed?.education?.length || 0
                const isLatest = idx === 0

                return (
                  <div
                    key={resume.id}
                    className="flex flex-col md:flex-row md:items-center justify-between p-4 sm:p-5 gap-4 hover:bg-muted/30 transition-colors"
                  >
                    {/* Resume Icon & Info */}
                    <div className="flex items-start gap-3.5">
                      <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary shrink-0 border border-primary/20">
                        <FileCheck className="size-5" />
                      </div>

                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm font-semibold text-foreground truncate max-w-[260px] sm:max-w-md">
                            {resume.file_name}
                          </p>
                          {isLatest && (
                            <Badge className="bg-primary/10 text-primary border-primary/30 text-[10px] font-medium">
                              Active / Primary
                            </Badge>
                          )}
                          <Badge variant="outline" className="text-[10px] uppercase font-mono">
                            {resume.file_type?.split("/").pop() || "PDF"}
                          </Badge>
                        </div>

                        {/* Metadata row */}
                        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Calendar className="size-3 text-primary/70" />
                            {formatDate(resume.created_at)}
                          </span>
                          <span>•</span>
                          <span className="flex items-center gap-1">
                            <HardDrive className="size-3 text-primary/70" />
                            {formatFileSize(resume.file_size)}
                          </span>
                        </div>

                        {/* Parsed summary badges */}
                        {parsed && (
                          <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] text-muted-foreground">
                            {skillsCount > 0 && (
                              <span className="inline-flex items-center gap-1 bg-muted px-2 py-0.5 rounded-md">
                                <Wrench className="size-3 text-primary" />
                                {skillsCount} Skills
                              </span>
                            )}
                            {expCount > 0 && (
                              <span className="inline-flex items-center gap-1 bg-muted px-2 py-0.5 rounded-md">
                                <Briefcase className="size-3 text-primary" />
                                {expCount} Positions
                              </span>
                            )}
                            {eduCount > 0 && (
                              <span className="inline-flex items-center gap-1 bg-muted px-2 py-0.5 rounded-md">
                                <GraduationCap className="size-3 text-primary" />
                                {eduCount} Degrees
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 self-end md:self-center shrink-0">
                      {parsed && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setInspectResume(resume)}
                          className="gap-1.5 text-xs h-8"
                          title="View all structured data extracted from this resume"
                        >
                          <Eye className="size-3.5" />
                          <span>View Details</span>
                        </Button>
                      )}

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDownload(resume)}
                        className="gap-1.5 text-xs h-8"
                        title="Download original file"
                      >
                        <Download className="size-3.5" />
                        <span>Download</span>
                      </Button>

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleApplyToProfile(resume)}
                        className="gap-1.5 text-xs h-8 text-primary hover:text-primary hover:bg-primary/10"
                        title="Populate Profile with data from this resume"
                      >
                        <Sparkles className="size-3.5" />
                        <span className="hidden sm:inline">Use for Profile</span>
                      </Button>

                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => handleDelete(resume)}
                        className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 size-8"
                        title="Delete resume"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Inspect Parsed Data Modal */}
      {inspectResume && inspectResume.parsed_data && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-md animate-in fade-in-0 duration-200"
          onClick={() => setInspectResume(null)}
        >
          <div
            className="relative w-full max-w-3xl max-h-[85vh] overflow-y-auto rounded-2xl border bg-card p-6 shadow-2xl space-y-6"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b pb-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-bold text-foreground">
                    Parsed Resume Data
                  </h3>
                  <Badge variant="outline" className="text-xs">
                    {inspectResume.file_name}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  Structured data extracted and available for AI application matching.
                </p>
              </div>

              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => setInspectResume(null)}
                className="size-8"
              >
                <X className="size-4" />
              </Button>
            </div>

            {/* Modal Body */}
            <div className="space-y-6 text-xs">
              {/* Profile Basic Info */}
              <div className="rounded-xl border bg-muted/30 p-4 space-y-2">
                <p className="font-semibold text-sm text-foreground">
                  {inspectResume.parsed_data.fullName || "Candidate"}
                </p>
                <p className="text-muted-foreground">
                  {inspectResume.parsed_data.headline || "Headline not specified"}
                </p>
                <div className="flex flex-wrap gap-4 pt-1 text-muted-foreground">
                  {inspectResume.parsed_data.email && (
                    <span>Email: {inspectResume.parsed_data.email}</span>
                  )}
                  {inspectResume.parsed_data.phone && (
                    <span>Phone: {inspectResume.parsed_data.phone}</span>
                  )}
                  {inspectResume.parsed_data.location && (
                    <span>Location: {inspectResume.parsed_data.location}</span>
                  )}
                </div>
              </div>

              {/* Summary */}
              {inspectResume.parsed_data.summary && (
                <div className="space-y-1">
                  <h4 className="font-semibold text-foreground uppercase tracking-wider text-[11px]">
                    Professional Summary
                  </h4>
                  <p className="rounded-lg border bg-muted/20 p-3 leading-relaxed text-muted-foreground">
                    {inspectResume.parsed_data.summary}
                  </p>
                </div>
              )}

              {/* Skills */}
              {inspectResume.parsed_data.skills && inspectResume.parsed_data.skills.length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-semibold text-foreground uppercase tracking-wider text-[11px]">
                    Extracted Skills ({inspectResume.parsed_data.skills.length})
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {inspectResume.parsed_data.skills.map((skill, sIdx) => (
                      <Badge key={sIdx} variant="secondary" className="text-[11px] font-normal">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {/* Work Experience */}
              {inspectResume.parsed_data.experience && inspectResume.parsed_data.experience.length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-semibold text-foreground uppercase tracking-wider text-[11px]">
                    Work Experience ({inspectResume.parsed_data.experience.length})
                  </h4>
                  <div className="space-y-2.5">
                    {inspectResume.parsed_data.experience.map((exp, eIdx) => (
                      <div key={eIdx} className="rounded-lg border p-3 space-y-1 bg-card">
                        <div className="flex justify-between font-semibold text-foreground">
                          <span>{exp.title}</span>
                          <span className="text-muted-foreground font-normal">
                            {exp.startDate} – {exp.current ? "Present" : exp.endDate}
                          </span>
                        </div>
                        <p className="text-primary font-medium">{exp.company}</p>
                        {exp.bullets && exp.bullets.length > 0 && (
                          <ul className="list-disc list-inside text-muted-foreground space-y-1 pt-1">
                            {exp.bullets.map((b, bIdx) => (
                              <li key={bIdx} className="leading-relaxed">{b}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Education */}
              {inspectResume.parsed_data.education && inspectResume.parsed_data.education.length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-semibold text-foreground uppercase tracking-wider text-[11px]">
                    Education ({inspectResume.parsed_data.education.length})
                  </h4>
                  <div className="space-y-2">
                    {inspectResume.parsed_data.education.map((edu, edIdx) => (
                      <div key={edIdx} className="rounded-lg border p-3 bg-card space-y-0.5">
                        <div className="flex justify-between font-semibold text-foreground">
                          <span>{edu.degree}</span>
                          <span className="text-muted-foreground font-normal">{edu.endDate}</span>
                        </div>
                        <p className="text-muted-foreground">{edu.institution}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Modal Actions */}
            <div className="flex justify-end gap-3 border-t pt-4">
              <Button variant="outline" size="sm" onClick={() => setInspectResume(null)}>
                Close
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  handleApplyToProfile(inspectResume)
                  setInspectResume(null)
                }}
                className="gap-2 font-semibold"
              >
                <Sparkles className="size-3.5" />
                <span>Apply to Active Profile</span>
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
