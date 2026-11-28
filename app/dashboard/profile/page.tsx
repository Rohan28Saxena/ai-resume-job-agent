"use client"

import * as React from "react"
import {
  User,
  Briefcase,
  GraduationCap,
  Wrench,
  FolderGit2,
  Award,
  Save,
  Plus,
  Trash2,
  UploadCloud,
  CheckCircle2,
  Sparkles,
  ExternalLink,
  Globe,
  Mail,
  Phone,
  MapPin,
  Loader2,
  AlertCircle,
} from "lucide-react"

function LinkedInIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" {...props}>
      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.46 10.9v8.37H9.2V10.9H6.46M7.83 6.64a1.65 1.65 0 0 0-1.66 1.66 1.66 1.66 0 0 0 1.66 1.65 1.66 1.66 0 0 0 1.65-1.65 1.65 1.65 0 0 0-1.65-1.66" />
    </svg>
  )
}

function GitHubIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" {...props}>
      <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2z" />
    </svg>
  )
}
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { useOnboarding } from "@/components/dashboard/onboarding-provider"
import { WorkExperience, Education, Project, Certification } from "@/lib/resume/types"

const POPULAR_SKILLS = [
  "React",
  "Next.js",
  "TypeScript",
  "JavaScript",
  "Node.js",
  "Python",
  "PostgreSQL",
  "Tailwind CSS",
  "Docker",
  "AWS",
  "GraphQL",
  "Git",
]

export default function ProfilePage() {
  const { openUploadModal } = useOnboarding()

  const [loading, setLoading] = React.useState(true)
  const [saving, setSaving] = React.useState(false)
  const [saveSuccess, setSaveSuccess] = React.useState(false)
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null)

  // Profile Form State
  const [fullName, setFullName] = React.useState("")
  const [email, setEmail] = React.useState("")
  const [phone, setPhone] = React.useState("")
  const [location, setLocation] = React.useState("")
  const [headline, setHeadline] = React.useState("")
  const [summary, setSummary] = React.useState("")
  const [website, setWebsite] = React.useState("")
  const [linkedinUrl, setLinkedinUrl] = React.useState("")
  const [githubUrl, setGithubUrl] = React.useState("")
  const [portfolioUrl, setPortfolioUrl] = React.useState("")

  const [skills, setSkills] = React.useState<string[]>([])
  const [newSkillInput, setNewSkillInput] = React.useState("")

  const [experience, setExperience] = React.useState<WorkExperience[]>([])
  const [education, setEducation] = React.useState<Education[]>([])
  const [projects, setProjects] = React.useState<Project[]>([])
  const [certifications, setCertifications] = React.useState<Certification[]>([])

  // Fetch initial profile
  const fetchProfile = React.useCallback(async () => {
    try {
      setLoading(true)
      const res = await fetch("/api/profile")
      if (!res.ok) throw new Error("Failed to load profile.")
      const data = await res.json()
      const p = data.profile || {}

      setFullName(p.full_name || "")
      setEmail(p.email || "")
      setPhone(p.phone || "")
      setLocation(p.location || "")
      setHeadline(p.headline || "")
      setSummary(p.summary || "")
      setWebsite(p.website || "")
      setLinkedinUrl(p.linkedin_url || "")
      setGithubUrl(p.github_url || "")
      setPortfolioUrl(p.portfolio_url || "")

      setSkills(Array.isArray(p.skills) ? p.skills : [])
      setExperience(Array.isArray(p.experience) ? p.experience : [])
      setEducation(Array.isArray(p.education) ? p.education : [])
      setProjects(Array.isArray(p.projects) ? p.projects : [])
      setCertifications(Array.isArray(p.certifications) ? p.certifications : [])
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error fetching profile"
      setErrorMessage(msg)
    } finally {
      setLoading(false)
    }
  }, [])

  React.useEffect(() => {
    fetchProfile()
  }, [fetchProfile])

  // Save changes handler
  const handleSaveProfile = async () => {
    try {
      setSaving(true)
      setSaveSuccess(false)
      setErrorMessage(null)

      const payload = {
        full_name: fullName.trim(),
        phone: phone.trim(),
        location: location.trim(),
        headline: headline.trim(),
        summary: summary.trim(),
        website: website.trim(),
        linkedin_url: linkedinUrl.trim(),
        github_url: githubUrl.trim(),
        portfolio_url: portfolioUrl.trim(),
        skills,
        experience,
        education,
        projects,
        certifications,
      }

      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || "Failed to update profile.")
      }

      setSaveSuccess(true)
      setTimeout(() => setSaveSuccess(false), 4000)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error saving profile."
      setErrorMessage(msg)
    } finally {
      setSaving(false)
    }
  }

  // Skill management
  const handleAddSkill = (skillToAdd: string) => {
    const trimmed = skillToAdd.trim()
    if (!trimmed || skills.includes(trimmed)) return
    setSkills([...skills, trimmed])
    setNewSkillInput("")
  }

  const handleRemoveSkill = (skillToRemove: string) => {
    setSkills(skills.filter((s) => s !== skillToRemove))
  }

  // Experience management
  const handleAddExperience = () => {
    const newExp: WorkExperience = {
      id: `exp-${Date.now()}`,
      company: "",
      title: "",
      location: "",
      startDate: "",
      endDate: "",
      current: false,
      bullets: [""],
    }
    setExperience([newExp, ...experience])
  }

  const handleUpdateExperience = (
    index: number,
    field: keyof WorkExperience,
    val: unknown
  ) => {
    const updated = [...experience]
    updated[index] = { ...updated[index], [field]: val }
    setExperience(updated)
  }

  const handleDeleteExperience = (index: number) => {
    setExperience(experience.filter((_, i) => i !== index))
  }

  const handleAddBullet = (expIndex: number) => {
    const updated = [...experience]
    updated[expIndex].bullets = [...(updated[expIndex].bullets || []), ""]
    setExperience(updated)
  }

  const handleUpdateBullet = (
    expIndex: number,
    bulletIndex: number,
    val: string
  ) => {
    const updated = [...experience]
    updated[expIndex].bullets[bulletIndex] = val
    setExperience(updated)
  }

  const handleDeleteBullet = (expIndex: number, bulletIndex: number) => {
    const updated = [...experience]
    updated[expIndex].bullets = updated[expIndex].bullets.filter(
      (_, i) => i !== bulletIndex
    )
    setExperience(updated)
  }

  // Education management
  const handleAddEducation = () => {
    const newEdu: Education = {
      id: `edu-${Date.now()}`,
      institution: "",
      degree: "",
      fieldOfStudy: "",
      startDate: "",
      endDate: "",
      gpa: "",
      details: "",
    }
    setEducation([newEdu, ...education])
  }

  const handleUpdateEducation = (
    index: number,
    field: keyof Education,
    val: string
  ) => {
    const updated = [...education]
    updated[index] = { ...updated[index], [field]: val }
    setEducation(updated)
  }

  const handleDeleteEducation = (index: number) => {
    setEducation(education.filter((_, i) => i !== index))
  }

  // Project management
  const handleAddProject = () => {
    const newProj: Project = {
      id: `proj-${Date.now()}`,
      title: "",
      description: "",
      link: "",
      techStack: [],
    }
    setProjects([newProj, ...projects])
  }

  const handleUpdateProject = (
    index: number,
    field: keyof Project,
    val: unknown
  ) => {
    const updated = [...projects]
    updated[index] = { ...updated[index], [field]: val }
    setProjects(updated)
  }

  const handleDeleteProject = (index: number) => {
    setProjects(projects.filter((_, i) => i !== index))
  }

  // Certification management
  const handleAddCertification = () => {
    const newCert: Certification = {
      id: `cert-${Date.now()}`,
      name: "",
      issuer: "",
      issueDate: "",
      credentialUrl: "",
    }
    setCertifications([newCert, ...certifications])
  }

  const handleUpdateCertification = (
    index: number,
    field: keyof Certification,
    val: string
  ) => {
    const updated = [...certifications]
    updated[index] = { ...updated[index], [field]: val }
    setCertifications(updated)
  }

  const handleDeleteCertification = (index: number) => {
    setCertifications(certifications.filter((_, i) => i !== index))
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-3">
        <Loader2 className="size-8 animate-spin text-primary" />
        <p className="text-xs text-muted-foreground">Loading candidate profile...</p>
      </div>
    )
  }

  const initials = fullName
    ? fullName
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "JB"

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-16">
      {/* Top Banner & Header Card */}
      <div className="relative overflow-hidden rounded-2xl border bg-card p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start md:items-center gap-4">
            <Avatar className="size-16 sm:size-20 border-2 border-primary/20 shadow-sm">
              <AvatarImage src="" />
              <AvatarFallback className="bg-primary/10 text-primary font-bold text-xl sm:text-2xl">
                {initials}
              </AvatarFallback>
            </Avatar>

            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                  {fullName || "Candidate Profile"}
                </h1>
                <Badge variant="outline" className="border-emerald-500/30 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 text-[11px] gap-1">
                  <CheckCircle2 className="size-3" />
                  Auto-populated
                </Badge>
              </div>

              <p className="text-sm font-medium text-muted-foreground">
                {headline || "No headline set"}
              </p>

              <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground pt-1">
                {email && (
                  <span className="flex items-center gap-1">
                    <Mail className="size-3.5 text-primary" />
                    {email}
                  </span>
                )}
                {phone && (
                  <span className="flex items-center gap-1">
                    <Phone className="size-3.5 text-primary" />
                    {phone}
                  </span>
                )}
                {location && (
                  <span className="flex items-center gap-1">
                    <MapPin className="size-3.5 text-primary" />
                    {location}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex items-center gap-3 self-end md:self-center">
            <Button
              variant="outline"
              size="sm"
              onClick={() => openUploadModal(fetchProfile)}
              className="gap-2 shadow-xs cursor-pointer"
            >
              <UploadCloud className="size-4 text-primary" />
              <span>Re-upload Resume</span>
            </Button>

            <Button
              size="sm"
              onClick={handleSaveProfile}
              disabled={saving}
              className="gap-2 shadow-sm font-semibold"
            >
              {saving ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Save className="size-4" />
              )}
              <span>{saving ? "Saving..." : "Save Changes"}</span>
            </Button>
          </div>
        </div>

        {/* Status Alerts */}
        {saveSuccess && (
          <div className="mt-4 flex items-center gap-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300 animate-in fade-in-0">
            <CheckCircle2 className="size-4 shrink-0" />
            <span>Profile updated successfully! All information saved to database.</span>
          </div>
        )}

        {errorMessage && (
          <div className="mt-4 flex items-center gap-2 rounded-lg bg-destructive/10 border border-destructive/30 px-3 py-2 text-xs text-destructive animate-in fade-in-0">
            <AlertCircle className="size-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}
      </div>

      {/* Main Tabbed Profile Editor */}
      <Tabs defaultValue="general" className="w-full space-y-6">
        <TabsList className="grid grid-cols-3 sm:grid-cols-6 h-auto p-1 bg-muted/60">
          <TabsTrigger value="general" className="gap-1.5 py-2">
            <User className="size-3.5" />
            <span>Personal</span>
          </TabsTrigger>
          <TabsTrigger value="summary" className="gap-1.5 py-2">
            <Sparkles className="size-3.5" />
            <span>Summary</span>
          </TabsTrigger>
          <TabsTrigger value="skills" className="gap-1.5 py-2">
            <Wrench className="size-3.5" />
            <span>Skills ({skills.length})</span>
          </TabsTrigger>
          <TabsTrigger value="experience" className="gap-1.5 py-2">
            <Briefcase className="size-3.5" />
            <span>Experience ({experience.length})</span>
          </TabsTrigger>
          <TabsTrigger value="education" className="gap-1.5 py-2">
            <GraduationCap className="size-3.5" />
            <span>Education ({education.length})</span>
          </TabsTrigger>
          <TabsTrigger value="projects" className="gap-1.5 py-2">
            <FolderGit2 className="size-3.5" />
            <span>Projects & Certs</span>
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Personal & Contact Information */}
        <TabsContent value="general" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <User className="size-4 text-primary" />
                <span>Contact & Basic Information</span>
              </CardTitle>
              <CardDescription>
                Your personal details, contact points, and professional presence.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="full_name">Full Name</Label>
                  <Input
                    id="full_name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. John Doe"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="headline">Headline / Job Title</Label>
                  <Input
                    id="headline"
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                    placeholder="e.g. Senior Full Stack Engineer"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="email">Email Address</Label>
                  <Input
                    id="email"
                    value={email}
                    disabled
                    className="bg-muted/50 cursor-not-allowed"
                    title="Email is managed via account settings"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input
                    id="phone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 (555) 000-0000"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="location">Location / City</Label>
                  <Input
                    id="location"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. San Francisco, CA or Remote"
                  />
                </div>
              </div>

              <Separator className="my-2" />

              <div className="space-y-1">
                <h4 className="text-xs font-semibold text-foreground uppercase tracking-wider">
                  Social Links & Portfolio
                </h4>
                <p className="text-xs text-muted-foreground">
                  Links extracted from your resume or added manually.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="linkedin" className="flex items-center gap-1.5">
                    <LinkedInIcon className="size-3.5 text-blue-600" />
                    <span>LinkedIn Profile</span>
                  </Label>
                  <Input
                    id="linkedin"
                    value={linkedinUrl}
                    onChange={(e) => setLinkedinUrl(e.target.value)}
                    placeholder="https://linkedin.com/in/username"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="github" className="flex items-center gap-1.5">
                    <GitHubIcon className="size-3.5 text-foreground" />
                    <span>GitHub Profile</span>
                  </Label>
                  <Input
                    id="github"
                    value={githubUrl}
                    onChange={(e) => setGithubUrl(e.target.value)}
                    placeholder="https://github.com/username"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="website" className="flex items-center gap-1.5">
                    <Globe className="size-3.5 text-emerald-600" />
                    <span>Portfolio / Website</span>
                  </Label>
                  <Input
                    id="website"
                    value={portfolioUrl || website}
                    onChange={(e) => {
                      setPortfolioUrl(e.target.value)
                      setWebsite(e.target.value)
                    }}
                    placeholder="https://yourportfolio.dev"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 2: Professional Summary */}
        <TabsContent value="summary" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Sparkles className="size-4 text-primary" />
                <span>Professional Summary</span>
              </CardTitle>
              <CardDescription>
                A high-level summary of your professional journey, career goals, and strengths.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Textarea
                rows={6}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Write a concise overview of your professional background, expertise, and target roles..."
                className="text-xs leading-relaxed"
              />
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>{summary.length} characters</span>
                <span className="text-[11px] text-primary">
                  Used by JobBuddy AI to craft tailored cover letters & elevator pitches
                </span>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 3: Skills */}
        <TabsContent value="skills" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Wrench className="size-4 text-primary" />
                <span>Skills & Technologies</span>
              </CardTitle>
              <CardDescription>
                Parsed technical proficiencies, tools, and industry expertise.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Add skill input */}
              <div className="flex gap-2 max-w-md">
                <Input
                  value={newSkillInput}
                  onChange={(e) => setNewSkillInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault()
                      handleAddSkill(newSkillInput)
                    }
                  }}
                  placeholder="Type a skill and press Enter..."
                />
                <Button
                  type="button"
                  onClick={() => handleAddSkill(newSkillInput)}
                  disabled={!newSkillInput.trim()}
                  size="sm"
                  className="gap-1.5"
                >
                  <Plus className="size-4" />
                  <span>Add</span>
                </Button>
              </div>

              {/* Current Skills list */}
              <div className="space-y-2">
                <Label className="text-xs text-muted-foreground">
                  Your Current Skills ({skills.length})
                </Label>
                {skills.length === 0 ? (
                  <p className="text-xs text-muted-foreground italic">
                    No skills added yet. Add one above or select from suggestions.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {skills.map((skill) => (
                      <Badge
                        key={skill}
                        variant="secondary"
                        className="px-2.5 py-1 text-xs gap-1.5 bg-primary/10 text-primary border-primary/20 hover:bg-primary/15 transition-colors"
                      >
                        <span>{skill}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveSkill(skill)}
                          className="text-primary/70 hover:text-primary transition-colors cursor-pointer"
                          title={`Remove ${skill}`}
                        >
                          ×
                        </button>
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              <Separator />

              {/* Suggestions */}
              <div className="space-y-2">
                <Label className="text-xs text-muted-foreground">
                  Recommended / Quick Add
                </Label>
                <div className="flex flex-wrap gap-1.5">
                  {POPULAR_SKILLS.filter((s) => !skills.includes(s)).map((skill) => (
                    <button
                      key={skill}
                      type="button"
                      onClick={() => handleAddSkill(skill)}
                      className="inline-flex items-center gap-1 rounded-md border border-dashed border-muted-foreground/30 bg-muted/40 px-2 py-0.5 text-xs text-muted-foreground hover:border-primary hover:text-primary hover:bg-primary/5 transition-colors"
                    >
                      <Plus className="size-3" />
                      <span>{skill}</span>
                    </button>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 4: Work Experience */}
        <TabsContent value="experience" className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-foreground">
                Work Experience ({experience.length})
              </h3>
              <p className="text-xs text-muted-foreground">
                Roles and accomplishments extracted from your resume.
              </p>
            </div>
            <Button
              type="button"
              onClick={handleAddExperience}
              size="sm"
              className="gap-1.5 font-semibold"
            >
              <Plus className="size-4" />
              <span>Add Position</span>
            </Button>
          </div>

          {experience.length === 0 ? (
            <Card className="p-8 text-center border-dashed">
              <div className="flex flex-col items-center gap-2">
                <Briefcase className="size-8 text-muted-foreground/50" />
                <p className="text-sm font-medium text-foreground">
                  No work experience listed
                </p>
                <p className="text-xs text-muted-foreground max-w-sm">
                  Add your past or current positions, or upload a resume to auto-fill.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleAddExperience}
                  className="mt-2 gap-1.5"
                >
                  <Plus className="size-4" />
                  <span>Add First Experience</span>
                </Button>
              </div>
            </Card>
          ) : (
            <div className="space-y-4">
              {experience.map((exp, expIdx) => (
                <Card key={exp.id || expIdx} className="overflow-hidden border shadow-xs">
                  <CardHeader className="bg-muted/30 pb-3 flex flex-row items-center justify-between">
                    <div className="space-y-0.5">
                      <CardTitle className="text-sm font-semibold flex items-center gap-2">
                        <Briefcase className="size-3.5 text-primary" />
                        <span>{exp.title || "Job Title"} at {exp.company || "Company"}</span>
                      </CardTitle>
                      <CardDescription className="text-xs">
                        {exp.startDate || "Start Date"} – {exp.current ? "Present" : (exp.endDate || "End Date")}
                      </CardDescription>
                    </div>

                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteExperience(expIdx)}
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive h-8 px-2"
                    >
                      <Trash2 className="size-4" />
                      <span className="sr-only">Delete</span>
                    </Button>
                  </CardHeader>

                  <CardContent className="space-y-4 pt-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label className="text-xs">Job Title</Label>
                        <Input
                          value={exp.title}
                          onChange={(e) => handleUpdateExperience(expIdx, "title", e.target.value)}
                          placeholder="e.g. Senior Software Engineer"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Company Name</Label>
                        <Input
                          value={exp.company}
                          onChange={(e) => handleUpdateExperience(expIdx, "company", e.target.value)}
                          placeholder="e.g. Acme Corp"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="space-y-1">
                        <Label className="text-xs">Start Date</Label>
                        <Input
                          value={exp.startDate || ""}
                          onChange={(e) => handleUpdateExperience(expIdx, "startDate", e.target.value)}
                          placeholder="e.g. Jan 2021"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">End Date</Label>
                        <Input
                          value={exp.endDate || ""}
                          disabled={exp.current}
                          onChange={(e) => handleUpdateExperience(expIdx, "endDate", e.target.value)}
                          placeholder={exp.current ? "Present" : "e.g. Dec 2023"}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Location</Label>
                        <Input
                          value={exp.location || ""}
                          onChange={(e) => handleUpdateExperience(expIdx, "location", e.target.value)}
                          placeholder="e.g. New York or Remote"
                        />
                      </div>
                    </div>

                    {/* Bullet Points */}
                    <div className="space-y-2 pt-1">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs font-semibold text-foreground">
                          Responsibilities & Achievements
                        </Label>
                        <Button
                          type="button"
                          variant="ghost"
                          size="xs"
                          onClick={() => handleAddBullet(expIdx)}
                          className="text-xs text-primary gap-1 h-6"
                        >
                          <Plus className="size-3" />
                          <span>Add Bullet</span>
                        </Button>
                      </div>

                      <div className="space-y-2">
                        {exp.bullets && exp.bullets.map((bullet, bIdx) => (
                          <div key={bIdx} className="flex items-start gap-2">
                            <span className="text-xs text-muted-foreground mt-2">•</span>
                            <Input
                              value={bullet}
                              onChange={(e) => handleUpdateBullet(expIdx, bIdx, e.target.value)}
                              placeholder="Key achievement, technology used, or impact..."
                              className="text-xs flex-1"
                            />
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              onClick={() => handleDeleteBullet(expIdx, bIdx)}
                              className="text-muted-foreground hover:text-destructive mt-1"
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Tab 5: Education */}
        <TabsContent value="education" className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-foreground">
                Education & Degrees ({education.length})
              </h3>
              <p className="text-xs text-muted-foreground">
                Academic institutions, degrees, and qualifications.
              </p>
            </div>
            <Button
              type="button"
              onClick={handleAddEducation}
              size="sm"
              className="gap-1.5 font-semibold"
            >
              <Plus className="size-4" />
              <span>Add Education</span>
            </Button>
          </div>

          {education.length === 0 ? (
            <Card className="p-8 text-center border-dashed">
              <div className="flex flex-col items-center gap-2">
                <GraduationCap className="size-8 text-muted-foreground/50" />
                <p className="text-sm font-medium text-foreground">
                  No education details added
                </p>
                <p className="text-xs text-muted-foreground max-w-sm">
                  Add your college, university, or bootcamps.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleAddEducation}
                  className="mt-2 gap-1.5"
                >
                  <Plus className="size-4" />
                  <span>Add First Education</span>
                </Button>
              </div>
            </Card>
          ) : (
            <div className="space-y-4">
              {education.map((edu, eduIdx) => (
                <Card key={edu.id || eduIdx} className="overflow-hidden border shadow-xs">
                  <CardHeader className="bg-muted/30 pb-3 flex flex-row items-center justify-between">
                    <div className="space-y-0.5">
                      <CardTitle className="text-sm font-semibold flex items-center gap-2">
                        <GraduationCap className="size-3.5 text-primary" />
                        <span>{edu.degree || "Degree"} – {edu.institution || "Institution"}</span>
                      </CardTitle>
                      <CardDescription className="text-xs">
                        {edu.startDate ? `${edu.startDate} – ` : ""}{edu.endDate || "Graduation Year"}
                      </CardDescription>
                    </div>

                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteEducation(eduIdx)}
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive h-8 px-2"
                    >
                      <Trash2 className="size-4" />
                      <span className="sr-only">Delete</span>
                    </Button>
                  </CardHeader>

                  <CardContent className="space-y-4 pt-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label className="text-xs">University / Institution</Label>
                        <Input
                          value={edu.institution}
                          onChange={(e) => handleUpdateEducation(eduIdx, "institution", e.target.value)}
                          placeholder="e.g. Stanford University"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Degree & Field of Study</Label>
                        <Input
                          value={edu.degree}
                          onChange={(e) => handleUpdateEducation(eduIdx, "degree", e.target.value)}
                          placeholder="e.g. B.S. in Computer Science"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="space-y-1">
                        <Label className="text-xs">Start Year</Label>
                        <Input
                          value={edu.startDate || ""}
                          onChange={(e) => handleUpdateEducation(eduIdx, "startDate", e.target.value)}
                          placeholder="e.g. 2018"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Graduation Year</Label>
                        <Input
                          value={edu.endDate || ""}
                          onChange={(e) => handleUpdateEducation(eduIdx, "endDate", e.target.value)}
                          placeholder="e.g. 2022"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">GPA / Grade</Label>
                        <Input
                          value={edu.gpa || ""}
                          onChange={(e) => handleUpdateEducation(eduIdx, "gpa", e.target.value)}
                          placeholder="e.g. 3.8 / 4.0"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs">Details / Coursework / Honors</Label>
                      <Input
                        value={edu.details || ""}
                        onChange={(e) => handleUpdateEducation(eduIdx, "details", e.target.value)}
                        placeholder="Relevant coursework, honors, activities..."
                      />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Tab 6: Projects & Certifications */}
        <TabsContent value="projects" className="space-y-6">
          {/* Projects Section */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-foreground">
                  Projects ({projects.length})
                </h3>
                <p className="text-xs text-muted-foreground">
                  Showcase personal, academic, or open-source projects.
                </p>
              </div>
              <Button
                type="button"
                onClick={handleAddProject}
                size="sm"
                className="gap-1.5"
              >
                <Plus className="size-4" />
                <span>Add Project</span>
              </Button>
            </div>

            {projects.length === 0 ? (
              <Card className="p-6 text-center border-dashed">
                <p className="text-xs text-muted-foreground">
                  No projects listed yet. Click &apos;Add Project&apos; to include your portfolio works.
                </p>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {projects.map((proj, pIdx) => (
                  <Card key={proj.id || pIdx} className="border shadow-xs">
                    <CardHeader className="p-4 pb-2 flex flex-row items-center justify-between">
                      <Input
                        value={proj.title}
                        onChange={(e) => handleUpdateProject(pIdx, "title", e.target.value)}
                        placeholder="Project Title"
                        className="font-semibold text-sm h-8"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => handleDeleteProject(pIdx)}
                        className="text-muted-foreground hover:text-destructive ml-2"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </CardHeader>
                    <CardContent className="p-4 pt-2 space-y-3">
                      <Textarea
                        rows={3}
                        value={proj.description}
                        onChange={(e) => handleUpdateProject(pIdx, "description", e.target.value)}
                        placeholder="Brief overview of project and technical impact..."
                        className="text-xs"
                      />
                      <div className="flex items-center gap-2">
                        <ExternalLink className="size-3.5 text-muted-foreground shrink-0" />
                        <Input
                          value={proj.link || ""}
                          onChange={(e) => handleUpdateProject(pIdx, "link", e.target.value)}
                          placeholder="Project URL / GitHub link"
                          className="text-xs h-8"
                        />
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>

          <Separator className="my-6" />

          {/* Certifications Section */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-foreground">
                  Certifications & Licenses ({certifications.length})
                </h3>
                <p className="text-xs text-muted-foreground">
                  Industry certifications, professional licenses, and accredited courses.
                </p>
              </div>
              <Button
                type="button"
                onClick={handleAddCertification}
                size="sm"
                className="gap-1.5"
              >
                <Plus className="size-4" />
                <span>Add Certification</span>
              </Button>
            </div>

            {certifications.length === 0 ? (
              <Card className="p-6 text-center border-dashed">
                <p className="text-xs text-muted-foreground">
                  No certifications listed yet.
                </p>
              </Card>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {certifications.map((cert, cIdx) => (
                  <Card key={cert.id || cIdx} className="border shadow-xs">
                    <CardHeader className="p-4 pb-2 flex flex-row items-center justify-between">
                      <div className="flex items-center gap-2 flex-1">
                        <Award className="size-4 text-primary shrink-0" />
                        <Input
                          value={cert.name}
                          onChange={(e) => handleUpdateCertification(cIdx, "name", e.target.value)}
                          placeholder="Certification Name e.g. AWS Solutions Architect"
                          className="font-medium text-xs h-8"
                        />
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => handleDeleteCertification(cIdx)}
                        className="text-muted-foreground hover:text-destructive ml-2"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </CardHeader>
                    <CardContent className="p-4 pt-2 space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        <Input
                          value={cert.issuer || ""}
                          onChange={(e) => handleUpdateCertification(cIdx, "issuer", e.target.value)}
                          placeholder="Issuer (e.g. Amazon)"
                          className="text-xs h-8"
                        />
                        <Input
                          value={cert.issueDate || ""}
                          onChange={(e) => handleUpdateCertification(cIdx, "issueDate", e.target.value)}
                          placeholder="Issue Date / Year"
                          className="text-xs h-8"
                        />
                      </div>
                      <Input
                        value={cert.credentialUrl || ""}
                        onChange={(e) => handleUpdateCertification(cIdx, "credentialUrl", e.target.value)}
                        placeholder="Credential URL or ID"
                        className="text-xs h-8"
                      />
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>

      {/* Floating / Bottom Save Bar */}
      <div className="sticky bottom-4 z-20 flex items-center justify-between rounded-xl border bg-card/95 backdrop-blur-md p-4 shadow-lg">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Sparkles className="size-4 text-primary" />
          <span>Keep your profile up to date for accurate AI job applications.</span>
        </div>

        <Button
          onClick={handleSaveProfile}
          disabled={saving}
          size="sm"
          className="gap-2 font-semibold shadow-sm px-6"
        >
          {saving ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Save className="size-4" />
          )}
          <span>{saving ? "Saving Changes..." : "Save Profile"}</span>
        </Button>
      </div>
    </div>
  )
}
