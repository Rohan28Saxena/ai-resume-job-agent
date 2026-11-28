export type JobPlatform = 'greenhouse' | 'lever' | 'workable' | 'wellfound'

export interface Job {
  id: string
  user_id: string
  platform: JobPlatform
  title: string
  company: string
  company_logo: string | null
  location: string | null
  salary: string | null
  job_type: string | null
  experience_level: string | null
  description: string | null
  tags: string[]
  match_score: number
  job_url: string
  source_url: string | null
  applied_status: boolean
  saved_status: boolean
  fetched_at: string
  created_at: string
}

export interface PlatformConfig {
  id: JobPlatform
  name: string
  domain: string
  searchSite: string
  description: string
  color: {
    bg: string
    text: string
    border: string
    activeBorder: string
    badgeBg: string
    badgeText: string
    accent: string
  }
}

export const PLATFORMS_CONFIG: Record<JobPlatform, PlatformConfig> = {
  greenhouse: {
    id: 'greenhouse',
    name: 'Greenhouse',
    domain: 'greenhouse.io/jobs',
    searchSite: 'site:greenhouse.io/jobs',
    description: 'High-growth tech leaders & established engineering teams',
    color: {
      bg: 'bg-emerald-500/10 dark:bg-emerald-500/15',
      text: 'text-emerald-700 dark:text-emerald-300',
      border: 'border-emerald-200 dark:border-emerald-800',
      activeBorder: 'border-emerald-500 dark:border-emerald-500 ring-2 ring-emerald-500/20',
      badgeBg: 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300',
      badgeText: 'text-emerald-700 dark:text-emerald-300',
      accent: '#10b981',
    },
  },
  lever: {
    id: 'lever',
    name: 'Lever',
    domain: 'lever.co/jobs',
    searchSite: 'site:lever.co/jobs',
    description: 'Modern venture-backed startups & hypergrowth scale-ups',
    color: {
      bg: 'bg-indigo-500/10 dark:bg-indigo-500/15',
      text: 'text-indigo-700 dark:text-indigo-300',
      border: 'border-indigo-200 dark:border-indigo-800',
      activeBorder: 'border-indigo-500 dark:border-indigo-500 ring-2 ring-indigo-500/20',
      badgeBg: 'bg-indigo-100 dark:bg-indigo-900/40 text-indigo-800 dark:text-indigo-300',
      badgeText: 'text-indigo-700 dark:text-indigo-300',
      accent: '#6366f1',
    },
  },
  workable: {
    id: 'workable',
    name: 'Workable',
    domain: 'workable.com/jobs',
    searchSite: 'site:workable.com/jobs',
    description: 'Global distributed teams & enterprise software organizations',
    color: {
      bg: 'bg-teal-500/10 dark:bg-teal-500/15',
      text: 'text-teal-700 dark:text-teal-300',
      border: 'border-teal-200 dark:border-teal-800',
      activeBorder: 'border-teal-500 dark:border-teal-500 ring-2 ring-teal-500/20',
      badgeBg: 'bg-teal-100 dark:bg-teal-900/40 text-teal-800 dark:text-teal-300',
      badgeText: 'text-teal-700 dark:text-teal-300',
      accent: '#14b8a6',
    },
  },
  wellfound: {
    id: 'wellfound',
    name: 'Wellfound',
    domain: 'wellfound.com/jobs',
    searchSite: 'site:wellfound.com/jobs',
    description: 'Seed to Series B startups with equity & early hires',
    color: {
      bg: 'bg-rose-500/10 dark:bg-rose-500/15',
      text: 'text-rose-700 dark:text-rose-300',
      border: 'border-rose-200 dark:border-rose-800',
      activeBorder: 'border-rose-500 dark:border-rose-500 ring-2 ring-rose-500/20',
      badgeBg: 'bg-rose-100 dark:bg-rose-900/40 text-rose-800 dark:text-rose-300',
      badgeText: 'text-rose-700 dark:text-rose-300',
      accent: '#f43f5e',
    },
  },
}

export interface JobsResponse {
  jobs: Job[]
  cached: boolean
  lastFetchedAt: string | null
  platforms: JobPlatform[]
  usedLiveSearch: boolean
}
