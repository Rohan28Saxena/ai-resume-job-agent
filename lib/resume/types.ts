export interface WorkExperience {
  id: string
  company: string
  title: string
  location?: string
  startDate?: string
  endDate?: string
  current?: boolean
  description?: string
  bullets: string[]
}

export interface Education {
  id: string
  institution: string
  degree: string
  fieldOfStudy?: string
  startDate?: string
  endDate?: string
  gpa?: string
  details?: string
}

export interface Project {
  id: string
  title: string
  description?: string
  link?: string
  techStack?: string[]
}

export interface Certification {
  id: string
  name: string
  issuer?: string
  issueDate?: string
  credentialUrl?: string
}

export interface ParsedResumeData {
  fullName: string
  email: string
  phone: string
  location: string
  headline: string
  summary: string
  website?: string
  linkedIn?: string
  gitHub?: string
  portfolio?: string
  skills: string[]
  experience: WorkExperience[]
  education: Education[]
  projects: Project[]
  certifications: Certification[]
  rawText?: string
}

export interface ResumeRecord {
  id: string
  user_id: string
  file_name: string
  file_path: string
  file_size: number
  file_type: string
  parsed_data: ParsedResumeData | null
  created_at: string
  updated_at: string
}
