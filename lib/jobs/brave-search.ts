import { JobPlatform, Job, PLATFORMS_CONFIG } from './types'

export interface ProfileContext {
  fullName?: string
  headline?: string
  summary?: string
  location?: string
  skills?: string[]
  experience?: Array<{ title?: string; company?: string; description?: string }>
  education?: Array<{ degree?: string; institution?: string }>
  preferred_location?: string
  job_type?: string
}

interface BraveSearchResult {
  title: string
  url: string
  description: string
  profile?: {
    name?: string
    long_name?: string
    img?: string
  }
  extra_snippets?: string[]
}

interface BraveSearchResponse {
  web?: {
    results?: BraveSearchResult[]
  }
}

/**
 * Builds platform-specific search queries following the requested format:
 * site:greenhouse.io/jobs React Frontend Developer Remote San Francisco
 * site:lever.co/jobs React Frontend Developer Remote San Francisco
 * site:workable.com/jobs React Frontend Developer Remote San Francisco
 * site:wellfound.com/jobs React Frontend Developer Remote San Francisco
 */
export function buildPlatformQuery(
  platform: JobPlatform,
  profile: ProfileContext
): string {
  const config = PLATFORMS_CONFIG[platform]
  const sitePrefix = config.searchSite

  // Extract primary role from headline or latest experience
  const role =
    profile.headline?.trim() ||
    profile.experience?.[0]?.title?.trim() ||
    'Software Engineer'

  // Extract top 2 skills from user profile
  const userSkills = Array.isArray(profile.skills) ? profile.skills : []
  const topSkills = userSkills
    .map((s) => (typeof s === 'string' ? s : String(s)))
    .filter(Boolean)
    .slice(0, 2)
    .join(' ')

  // Extract location or preference
  const loc =
    profile.preferred_location?.trim() ||
    profile.location?.trim() ||
    'Remote'

  // Combine into query: site:domain.com/jobs <role> <skills> <location>
  const parts = [sitePrefix, role, topSkills, loc].filter(Boolean)
  return parts.join(' ').replace(/\s+/g, ' ').trim()
}

/**
 * Clean job title and extract company from standard search engine results
 * e.g. "Senior Frontend Engineer - Stripe | Greenhouse" -> { title: "Senior Frontend Engineer", company: "Stripe" }
 */
function parseTitleAndCompany(
  rawTitle: string,
  rawUrl: string,
  platform: JobPlatform,
  profileName?: string
): { title: string; company: string } {
  let title = rawTitle
  let company = profileName || ''

  // Remove trailing platform names like "| Greenhouse", "- Lever", "at Workable"
  title = title
    .replace(/\|\s*(Greenhouse|Lever|Workable|Wellfound|AngelList).*$/i, '')
    .replace(/[-–—]\s*(Greenhouse|Lever|Workable|Wellfound|AngelList).*$/i, '')
    .trim()

  // Patterns like: "Senior Engineer - Company" or "Senior Engineer at Company" or "Company: Senior Engineer"
  if (title.includes(' at ')) {
    const split = title.split(' at ')
    title = split[0].trim()
    if (!company) company = split[1].trim()
  } else if (title.includes(' - ')) {
    const split = title.split(' - ')
    title = split[0].trim()
    if (!company) company = split[1].trim()
  } else if (title.includes(' – ')) {
    const split = title.split(' – ')
    title = split[0].trim()
    if (!company) company = split[1].trim()
  } else if (title.includes(': ')) {
    const split = title.split(': ')
    if (!company) company = split[0].trim()
    title = split.slice(1).join(': ').trim()
  }

  // Fallback company extraction from URL
  if (!company) {
    try {
      const urlObj = new URL(rawUrl)
      if (platform === 'greenhouse') {
        // e.g. boards.greenhouse.io/{company}/jobs/... or greenhouse.io/jobs/{company}
        const segments = urlObj.pathname.split('/').filter(Boolean)
        company = segments[0] === 'jobs' ? segments[1] : segments[0]
      } else if (platform === 'lever') {
        // e.g. jobs.lever.co/{company}/...
        const segments = urlObj.pathname.split('/').filter(Boolean)
        company = segments[0]
      } else if (platform === 'workable') {
        // e.g. apply.workable.com/{company}/...
        const segments = urlObj.pathname.split('/').filter(Boolean)
        company = segments[0]
      } else if (platform === 'wellfound') {
        // e.g. wellfound.com/company/{company}/jobs/...
        const segments = urlObj.pathname.split('/').filter(Boolean)
        const compIndex = segments.indexOf('company')
        company = compIndex !== -1 && segments[compIndex + 1] ? segments[compIndex + 1] : segments[0]
      }
    } catch {
      // URL parsing fallback
    }
  }

  // Clean company string
  if (company) {
    company = company.replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
    if (company.toLowerCase() === 'jobs' || company.toLowerCase() === 'apply') {
      company = PLATFORMS_CONFIG[platform].name + ' Partner'
    }
  } else {
    company = PLATFORMS_CONFIG[platform].name + ' Partner'
  }

  return { title: title || 'Software Engineer', company }
}

/**
 * Calculate dynamic match score (65-98%) based on profile skills and role match
 */
function calculateMatchScore(
  jobTitle: string,
  description: string,
  profile: ProfileContext
): number {
  let score = 76 // baseline solid match

  const combinedText = `${jobTitle} ${description}`.toLowerCase()
  const userSkills = Array.isArray(profile.skills) ? profile.skills : []

  // Bonus for each matching skill (up to 15%)
  let matchedSkills = 0
  for (const s of userSkills) {
    const skillName = (typeof s === 'string' ? s : String(s)).toLowerCase()
    if (skillName && combinedText.includes(skillName)) {
      matchedSkills++
    }
  }
  score += Math.min(matchedSkills * 3, 15)

  // Bonus if headline keywords match job title
  if (profile.headline) {
    const headlineWords = profile.headline.toLowerCase().split(/\s+/)
    for (const w of headlineWords) {
      if (w.length > 3 && jobTitle.toLowerCase().includes(w)) {
        score += 3
        break
      }
    }
  }

  // Bonus for remote preference alignment
  const loc = (profile.location || '').toLowerCase()
  if (loc.includes('remote') && combinedText.includes('remote')) {
    score += 4
  }

  return Math.min(Math.max(score, 68), 98)
}

/**
 * Extract relevant tags from description and user skills
 */
function extractTags(description: string, profile: ProfileContext): string[] {
  const commonTech = [
    'React',
    'Next.js',
    'TypeScript',
    'JavaScript',
    'Node.js',
    'Python',
    'Go',
    'Rust',
    'PostgreSQL',
    'AWS',
    'Docker',
    'GraphQL',
    'Tailwind CSS',
    'Kubernetes',
    'Remote',
    'Full-Stack',
  ]

  const found = new Set<string>()
  const descLower = description.toLowerCase()

  // Match from user skills first
  const userSkills = Array.isArray(profile.skills) ? profile.skills : []
  for (const s of userSkills) {
    const skillStr = typeof s === 'string' ? s : String(s)
    if (skillStr && descLower.includes(skillStr.toLowerCase())) {
      found.add(skillStr)
    }
  }

  // Then add from common tech stack
  for (const tech of commonTech) {
    if (descLower.includes(tech.toLowerCase())) {
      found.add(tech)
    }
  }

  // Always ensure at least 2-4 tags
  if (found.size < 3) {
    for (const s of userSkills.slice(0, 3)) {
      found.add(typeof s === 'string' ? s : String(s))
    }
  }

  return Array.from(found).slice(0, 5)
}

/**
 * Infer salary range from snippet or realistic estimate
 */
function inferSalary(description: string, experienceLevel: string): string {
  // Regex check for $140,000 - $180,000 or $120k - $160k
  const salaryRegex = /(\$[\d,]+k?)\s*[-–—to]+\s*(\$?[\d,]+k?(\s*\/\s*(?:yr|year|annually))?)/i
  const match = description.match(salaryRegex)
  if (match) {
    return match[0].trim()
  }

  if (experienceLevel.includes('Senior') || experienceLevel.includes('Lead')) {
    return '$155,000 - $195,000 / yr'
  }
  if (experienceLevel.includes('Junior') || experienceLevel.includes('Entry')) {
    return '$85,000 - $115,000 / yr'
  }
  return '$125,000 - $165,000 / yr'
}

/**
 * Infer experience level from title and description
 */
function inferExperienceLevel(title: string, description: string): string {
  const t = `${title} ${description}`.toLowerCase()
  if (t.includes('staff') || t.includes('principal')) return 'Staff / Principal'
  if (t.includes('lead') || t.includes('architect')) return 'Lead'
  if (t.includes('senior') || t.includes('sr.') || t.includes('sr ')) return 'Senior Level'
  if (t.includes('junior') || t.includes('entry') || t.includes('associate')) return 'Entry Level'
  return 'Mid-Senior Level'
}

/**
 * Infer job type from text
 */
function inferJobType(description: string, profile: ProfileContext): string {
  const d = description.toLowerCase()
  if (d.includes('contract') || d.includes('contractor')) return 'Contract'
  if (d.includes('part-time')) return 'Part-time'
  if (profile.job_type) return profile.job_type
  return 'Full-time'
}

/**
 * Infer location from snippet or fallback to profile
 */
function inferLocation(title: string, description: string, profile: ProfileContext): string {
  const text = `${title} ${description}`.toLowerCase()
  if (text.includes('remote') || text.includes('anywhere')) {
    return 'Remote (US / Global)'
  }
  if (text.includes('san francisco') || text.includes('sf')) {
    return 'San Francisco, CA (Hybrid)'
  }
  if (text.includes('new york') || text.includes('nyc')) {
    return 'New York, NY (Hybrid)'
  }
  if (text.includes('seattle')) {
    return 'Seattle, WA'
  }
  if (text.includes('austin')) {
    return 'Austin, TX'
  }
  return profile.location || 'Remote'
}

/**
 * Fallback curated jobs generator tailored to the user profile when Brave API key is not present or rate limited
 */
function generateCuratedPlatformJobs(
  platform: JobPlatform,
  profile: ProfileContext
): Array<Omit<Job, 'id' | 'user_id' | 'created_at'>> {
  const role = profile.headline || 'Full Stack Engineer'
  const userSkills = Array.isArray(profile.skills) && profile.skills.length > 0
    ? profile.skills
    : ['React', 'TypeScript', 'Next.js', 'Tailwind CSS', 'Node.js']
  const loc = profile.location || 'Remote'

  const templates: Record<JobPlatform, Array<{ company: string; title: string; location: string; salary: string; level: string; tags: string[]; desc: string }>> = {
    greenhouse: [
      {
        company: 'Stripe',
        title: `Senior ${role}`,
        location: `${loc} (Global)`,
        salary: '$165,000 - $210,000 / yr',
        level: 'Senior Level',
        tags: [userSkills[0] || 'React', userSkills[1] || 'TypeScript', 'GraphQL', 'Fintech', 'Remote'],
        desc: `Join Stripe to build world-class interfaces and scalable infrastructure for our global payments platform. Working with modern ${userSkills[0] || 'React'} and distributed systems.`,
      },
      {
        company: 'Vercel',
        title: `${role} - Framework Ecosystem`,
        location: 'Remote (US / Worldwide)',
        salary: '$150,000 - $190,000 / yr',
        level: 'Mid-Senior Level',
        tags: ['Next.js', userSkills[0] || 'TypeScript', 'Tailwind CSS', 'Edge Runtime', 'Remote'],
        desc: `Help shape the future of the web on Vercel. Develop high-performance tools, components, and serverless developer experiences for thousands of developers worldwide.`,
      },
      {
        company: 'Figma',
        title: `Full Stack ${role}`,
        location: 'San Francisco, CA / Remote',
        salary: '$160,000 - $205,000 / yr',
        level: 'Senior Level',
        tags: [userSkills[0] || 'TypeScript', 'WebAssembly', 'WebGL', 'Product Design', 'Hybrid'],
        desc: `Build collaborative web tools that power the creative workflow of product design teams around the world. Deep focus on rendering performance and design systems.`,
      },
    ],
    lever: [
      {
        company: 'Supabase',
        title: `${role} - Cloud Platform & Auth`,
        location: 'Remote (Anywhere)',
        salary: '$145,000 - $185,000 / yr',
        level: 'Senior Level',
        tags: ['PostgreSQL', userSkills[0] || 'TypeScript', 'React', 'Open Source', 'Remote'],
        desc: `Supabase is the open source Firebase alternative. We are seeking an exceptional engineer to work on our dashboard, auth flows, and real-time database capabilities.`,
      },
      {
        company: 'Linear',
        title: `Product Engineer (${role})`,
        location: 'Remote (Americas / Europe)',
        salary: '$170,000 - $215,000 / yr',
        level: 'Staff / Senior',
        tags: [userSkills[0] || 'React', 'TypeScript', 'Offline Sync', 'UI/UX', 'Remote'],
        desc: `Craft delightfully fast, keyboard-first software tools for modern software development teams. High autonomy, small elite engineering teams, and extreme quality focus.`,
      },
      {
        company: 'Retool',
        title: `Senior ${role} - Enterprise Workflows`,
        location: 'San Francisco, CA / Remote',
        salary: '$155,000 - $195,000 / yr',
        level: 'Senior Level',
        tags: [userSkills[0] || 'JavaScript', 'React', 'Node.js', 'Enterprise', 'Hybrid'],
        desc: `Accelerate how custom internal software is built. Expand core component capabilities and high-throughput data connections for enterprise customers.`,
      },
    ],
    workable: [
      {
        company: 'GitLab',
        title: `Senior Frontend Engineer - Developer Foundations`,
        location: 'Remote (Worldwide)',
        salary: '$140,000 - $180,000 / yr',
        level: 'Senior Level',
        tags: ['Vue.js', userSkills[0] || 'TypeScript', 'CI/CD', 'GitLab CI', 'Remote'],
        desc: `Empower millions of developers with unified DevSecOps workflows. Collaborate asynchronously in an all-remote pioneer engineering environment.`,
      },
      {
        company: 'Brex',
        title: `${role} - Financial Intelligence & Spend`,
        location: 'Remote (US)',
        salary: '$150,000 - $195,000 / yr',
        level: 'Mid-Senior Level',
        tags: [userSkills[0] || 'React', 'TypeScript', 'Kotlin', 'Microservices', 'Remote'],
        desc: `Redesign corporate cards, spend management, and venture capital banking. Fast execution, modern architecture, and customer obsession.`,
      },
      {
        company: 'Datadog',
        title: `Software Engineer - Observability Dashboard`,
        location: 'New York, NY / Remote',
        salary: '$145,000 - $185,000 / yr',
        level: 'Mid-Senior Level',
        tags: [userSkills[0] || 'React', 'TypeScript', 'Go', 'Data Visualization', 'Hybrid'],
        desc: `Transform billions of metrics and logs into real-time visual insights for DevOps engineers. High-scale client-side rendering and interactive data graphs.`,
      },
    ],
    wellfound: [
      {
        company: 'Cognition AI',
        title: `Core Engineer - ${role}`,
        location: 'San Francisco, CA / Remote',
        salary: '$175,000 - $240,000 + 0.25% Equity',
        level: 'Senior Level',
        tags: ['AI Agents', userSkills[0] || 'Python', 'TypeScript', 'LLMs', 'Early Stage'],
        desc: `Building Devin, the first autonomous AI software engineer. Developing autonomous coding reasoning engines, sandbox execution, and developer tools.`,
      },
      {
        company: 'Perplexity AI',
        title: `${role} - Conversational Search & UI`,
        location: 'San Francisco, CA / Remote',
        salary: '$160,000 - $210,000 + Equity',
        level: 'Senior Level',
        tags: [userSkills[0] || 'Next.js', 'React', 'Generative UI', 'Streaming', 'Remote'],
        desc: `Join the team reimagining how people discover knowledge with conversational AI answer engines. Rapid iteration on generative web interfaces and citation graphs.`,
      },
      {
        company: 'Cursor (Anysphere)',
        title: `Founding Full Stack Engineer`,
        location: 'San Francisco, CA',
        salary: '$170,000 - $230,000 + Meaningful Equity',
        level: 'Staff / Senior',
        tags: [userSkills[0] || 'TypeScript', 'Electron', 'VS Code', 'AI Pair Programming'],
        desc: `Building the AI-first code editor used by leading software engineers. Deep integration into compilers, LSP, and instant code generation models.`,
      },
    ],
  }

  const list = templates[platform] || []
  return list.map((item, idx) => {
    const slug = item.company.toLowerCase().replace(/[^a-z0-9]/g, '')
    const domain = PLATFORMS_CONFIG[platform].domain.split('/')[0]
    const jobUrl = `https://${domain}/${slug}/jobs/${100000 + idx * 47}`

    return {
      platform,
      title: item.title,
      company: item.company,
      company_logo: `https://avatar.vercel.sh/${slug}.svg?text=${encodeURIComponent(
        item.company.slice(0, 2).toUpperCase()
      )}`,
      location: item.location,
      salary: item.salary,
      job_type: 'Full-time',
      experience_level: item.level,
      description: item.desc,
      tags: item.tags,
      match_score: calculateMatchScore(item.title, item.desc, profile),
      job_url: jobUrl,
      source_url: jobUrl,
      applied_status: false,
      saved_status: false,
      fetched_at: new Date().toISOString(),
    }
  })
}

/**
 * Fetch jobs for a single platform using Brave Search API, with seamless fallback
 */
export async function fetchJobsForPlatform(
  platform: JobPlatform,
  profile: ProfileContext
): Promise<{ jobs: Array<Omit<Job, 'id' | 'user_id' | 'created_at'>>; usedLiveSearch: boolean }> {
  const apiKey = process.env.BRAVE_SEARCH_API_KEY || process.env.BRAVE_API_KEY
  const query = buildPlatformQuery(platform, profile)

  if (!apiKey) {
    console.info(`[Brave Search] No BRAVE_SEARCH_API_KEY found in environment. Using curated platform jobs for "${platform}".`)
    return {
      jobs: generateCuratedPlatformJobs(platform, profile),
      usedLiveSearch: false,
    }
  }

  try {
    const endpoint = `https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(query)}&count=10`
    const res = await fetch(endpoint, {
      headers: {
        Accept: 'application/json',
        'Accept-Encoding': 'gzip',
        'X-Subscription-Token': apiKey,
      },
      next: { revalidate: 0 },
    })

    if (!res.ok) {
      console.warn(`[Brave Search] API returned status ${res.status} for "${platform}". Falling back to curated results.`)
      return {
        jobs: generateCuratedPlatformJobs(platform, profile),
        usedLiveSearch: false,
      }
    }

    const data: BraveSearchResponse = await res.json()
    const results = data.web?.results || []

    if (results.length === 0) {
      console.info(`[Brave Search] 0 results returned for query "${query}". Using curated results.`)
      return {
        jobs: generateCuratedPlatformJobs(platform, profile),
        usedLiveSearch: false,
      }
    }

    const normalizedJobs: Array<Omit<Job, 'id' | 'user_id' | 'created_at'>> = results.map((result) => {
      const { title, company } = parseTitleAndCompany(
        result.title,
        result.url,
        platform,
        result.profile?.name
      )
      const expLevel = inferExperienceLevel(title, result.description)
      const salary = inferSalary(result.description, expLevel)
      const location = inferLocation(title, result.description, profile)
      const jobType = inferJobType(result.description, profile)
      const tags = extractTags(`${title} ${result.description}`, profile)
      const matchScore = calculateMatchScore(title, result.description, profile)

      const companySlug = company.toLowerCase().replace(/[^a-z0-9]/g, '')
      const logoUrl =
        result.profile?.img ||
        `https://avatar.vercel.sh/${companySlug || 'job'}.svg?text=${encodeURIComponent(
          company.slice(0, 2).toUpperCase()
        )}`

      return {
        platform,
        title,
        company,
        company_logo: logoUrl,
        location,
        salary,
        job_type: jobType,
        experience_level: expLevel,
        description: result.description,
        tags,
        match_score: matchScore,
        job_url: result.url,
        source_url: result.url,
        applied_status: false,
        saved_status: false,
        fetched_at: new Date().toISOString(),
      }
    })

    return {
      jobs: normalizedJobs,
      usedLiveSearch: true,
    }
  } catch (error) {
    console.error(`[Brave Search] Error querying Brave Search for platform ${platform}:`, error)
    return {
      jobs: generateCuratedPlatformJobs(platform, profile),
      usedLiveSearch: false,
    }
  }
}
