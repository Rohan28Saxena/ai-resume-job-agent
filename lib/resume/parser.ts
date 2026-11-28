import { GoogleGenerativeAI } from '@google/generative-ai'
import { ParsedResumeData, WorkExperience, Education, Project, Certification } from './types'

// Common tech & professional skills dictionary for keyword matching in fallback parser
const KNOWN_SKILLS = [
  'JavaScript', 'TypeScript', 'Python', 'Java', 'C++', 'C#', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Go', 'Rust', 'SQL',
  'React', 'Next.js', 'Vue.js', 'Angular', 'Svelte', 'Node.js', 'Express.js', 'Nest.js', 'Django', 'FastAPI', 'Flask',
  'Spring Boot', 'ASP.NET', 'GraphQL', 'REST API', 'HTML5', 'CSS3', 'Tailwind CSS', 'Sass', 'Bootstrap',
  'PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'Supabase', 'Firebase', 'DynamoDB', 'SQLite', 'Prisma', 'TypeORM',
  'AWS', 'Azure', 'Google Cloud', 'GCP', 'Docker', 'Kubernetes', 'CI/CD', 'GitHub Actions', 'Terraform', 'Linux',
  'Git', 'GitHub', 'GitLab', 'Jira', 'Agile', 'Scrum', 'Figma', 'Jest', 'Cypress', 'Playwright', 'Unit Testing',
  'Machine Learning', 'Deep Learning', 'PyTorch', 'TensorFlow', 'LLMs', 'OpenAI', 'LangChain', 'Data Analysis',
  'Pandas', 'NumPy', 'Scikit-learn', 'Power BI', 'Tableau', 'Microservices', 'System Design', 'Project Management'
]

/**
 * Recursively strips null bytes (\u0000) and unsupported non-printable control characters
 * from strings, objects, and arrays so PostgreSQL JSONB and text columns accept them safely.
 */
export function sanitizeForPostgres<T>(val: T): T {
  if (typeof val === 'string') {
    return val
      .replace(/\u0000/g, '')
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '') as unknown as T
  }
  if (Array.isArray(val)) {
    return val.map((item) => sanitizeForPostgres(item)) as unknown as T
  }
  if (val !== null && typeof val === 'object') {
    const cleaned: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(val)) {
      cleaned[key] = sanitizeForPostgres(value)
    }
    return cleaned as unknown as T
  }
  return val
}

/**
 * Extracts plain text from an uploaded file Buffer (PDF, text, docx).
 */
export async function extractTextFromFileBuffer(buffer: Buffer, fileName: string, mimeType: string): Promise<string> {
  const lowerName = fileName.toLowerCase()
  let text = ''

  if (mimeType === 'application/pdf' || lowerName.endsWith('.pdf')) {
    // 1. Try pdf-parse v2 class syntax
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const pdfLib = require('pdf-parse')
      if (pdfLib && typeof pdfLib.PDFParse === 'function') {
        const parser = new pdfLib.PDFParse({ data: buffer })
        const res = await parser.getText()
        if (res && res.text && res.text.trim().length > 0) {
          text = res.text
        }
      } else if (typeof pdfLib === 'function') {
        const res = await pdfLib(buffer)
        if (res && res.text && res.text.trim().length > 0) {
          text = res.text
        }
      } else if (pdfLib && typeof pdfLib.default === 'function') {
        const res = await pdfLib.default(buffer)
        if (res && res.text && res.text.trim().length > 0) {
          text = res.text
        }
      }
    } catch (err) {
      console.warn('PDFParse extraction notice:', err)
    }

    // 2. Stream & text-block extraction fallback for PDFs
    if (!text) {
      try {
        const raw = buffer.toString('binary')
        const textChunks: string[] = []
        const tjRegex = /\(([^)]+)\)\s*Tj/g
        let match
        while ((match = tjRegex.exec(raw)) !== null) {
          textChunks.push(match[1])
        }
        if (textChunks.length > 5) {
          text = textChunks.join(' ')
        }
      } catch {
        // ignore
      }
    }
  } else if (mimeType.includes('text') || lowerName.endsWith('.txt') || lowerName.endsWith('.md')) {
    text = buffer.toString('utf-8')
  } else {
    // Fallback for docx or other formats
    try {
      const raw = buffer.toString('utf-8')
      const cleaned = raw.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
      text = cleaned.slice(0, 20000)
    } catch {
      text = ''
    }
  }

  // Strip all null bytes and invalid control characters from extracted text
  return text.replace(/\u0000/g, '').replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
}

const SYSTEM_EXTRACTION_PROMPT = `You are an elite, highly accurate AI Resume Parser and Career Intelligence Specialist.
Your task is to analyze the provided resume document and extract ALL information with complete precision, depth, and fidelity.
Do not omit any details, jobs, skills, or bullet points.

Return a STRICT JSON object matching this exact schema:
{
  "fullName": "Candidate full legal/preferred name",
  "email": "Candidate primary email address",
  "phone": "Candidate telephone / mobile number",
  "location": "City, State, and/or Country (or 'Remote')",
  "headline": "Professional title or headline (e.g. 'Senior Full Stack Engineer | React & Cloud Architect')",
  "summary": "Full professional summary or career objective narrative",
  "website": "Personal portfolio website URL",
  "linkedIn": "Full LinkedIn profile URL (e.g. https://linkedin.com/in/...)",
  "gitHub": "Full GitHub profile URL (e.g. https://github.com/...)",
  "portfolio": "Portfolio or project link URL",
  "skills": ["Skill 1", "Skill 2", "Skill 3", ...],
  "experience": [
    {
      "company": "Company / Organization Name",
      "title": "Job Title / Role",
      "location": "Job Location or Remote",
      "startDate": "Start date (e.g. 'Jan 2021')",
      "endDate": "End date (e.g. 'Present' or 'Dec 2023')",
      "current": true or false,
      "bullets": [
        "First key accomplishment, responsibility or metric...",
        "Second key accomplishment, responsibility or metric..."
      ]
    }
  ],
  "education": [
    {
      "institution": "University / College / School Name",
      "degree": "Degree name (e.g. 'B.S. in Computer Science')",
      "fieldOfStudy": "Field or Major (e.g. 'Computer Science')",
      "startDate": "Start Year/Date",
      "endDate": "Graduation Year/Date",
      "gpa": "GPA or Grade if mentioned",
      "details": "Honors, awards, relevant courses, or activities"
    }
  ],
  "projects": [
    {
      "title": "Project Title",
      "description": "Comprehensive project description and technical achievements",
      "link": "Project URL or GitHub repository",
      "techStack": ["Technology 1", "Technology 2"]
    }
  ],
  "certifications": [
    {
      "name": "Certification Name",
      "issuer": "Issuing Organization (e.g. AWS, Microsoft, Google)",
      "issueDate": "Issue Date or Year",
      "credentialUrl": "Credential URL or Verification ID"
    }
  ]
}

Important Instructions:
1. Extract ALL skills mentioned across the entire resume (programming languages, libraries, frameworks, cloud services, databases, devops tools, and methodologies).
2. For each work experience, capture ALL bullet points and responsibilities verbatim, preserving quantifiable achievements and metrics (e.g., percentages, dollar amounts, performance gains).
3. If any field is not explicitly present in the resume, provide an empty string or empty array.
4. Output ONLY the raw JSON object. Do NOT wrap in markdown backticks or commentary.`

/**
 * AI Parsing using Google Gemini API with multimodal PDF understanding and text support.
 */
async function parseWithGemini(
  buffer: Buffer,
  fileName: string,
  mimeType: string,
  extractedText: string
): Promise<ParsedResumeData | null> {
  const geminiKey = (process.env.GEMINI_API_KEY || process.env.NEXT_PUBLIC_GEMINI_API_KEY || '').trim()
  if (!geminiKey) return null

  const isPdf = mimeType === 'application/pdf' || fileName.toLowerCase().endsWith('.pdf')

  // 1. Try Google Generative AI SDK with multimodal PDF inlineData or text
  try {
    const genAI = new GoogleGenerativeAI(geminiKey)
    const model = genAI.getGenerativeModel({
      model: 'gemini-1.5-flash',
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.1,
      },
    })

    const contentParts: Array<{ text: string } | { inlineData: { data: string; mimeType: string } }> = []

    if (isPdf && buffer.length > 0 && buffer.length < 15 * 1024 * 1024) {
      // Pass multimodal PDF document directly
      contentParts.push({
        inlineData: {
          data: buffer.toString('base64'),
          mimeType: 'application/pdf',
        },
      })
      contentParts.push({
        text: `${SYSTEM_EXTRACTION_PROMPT}\n\nPlease thoroughly analyze this attached resume PDF document and extract all candidate details into the JSON schema.`,
      })
    } else {
      contentParts.push({
        text: `${SYSTEM_EXTRACTION_PROMPT}\n\nRESUME DOCUMENT CONTENT (${fileName}):\n${extractedText.slice(0, 25000)}`,
      })
    }

    const result = await model.generateContent(contentParts)
    const responseText = result.response.text()

    if (responseText) {
      const cleaned = responseText
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim()
      const parsed = JSON.parse(cleaned)
      return normalizeParsedData(parsed, extractedText)
    }
  } catch (sdkError) {
    console.warn('Gemini SDK extraction attempt failed, trying REST endpoint fallback:', sdkError)
  }

  // 2. Direct REST fallback for Google Gemini API
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiKey}`
    const promptText = `${SYSTEM_EXTRACTION_PROMPT}\n\nRESUME CONTENT (${fileName}):\n${extractedText.slice(0, 25000)}`

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [{ text: promptText }],
          },
        ],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.1,
        },
      }),
    })

    if (response.ok) {
      const json = await response.json()
      const rawContent = json.candidates?.[0]?.content?.parts?.[0]?.text
      if (rawContent) {
        const cleaned = rawContent
          .replace(/^```json\s*/i, '')
          .replace(/^```\s*/i, '')
          .replace(/\s*```$/i, '')
          .trim()
        const parsed = JSON.parse(cleaned)
        return normalizeParsedData(parsed, extractedText)
      }
    }
  } catch (restError) {
    console.warn('Gemini REST API extraction error:', restError)
  }

  return null
}

/**
 * Secondary LLM fallback: OpenAI if OPENAI_API_KEY is configured.
 */
async function parseWithOpenAI(text: string): Promise<ParsedResumeData | null> {
  const openaiKey = (process.env.OPENAI_API_KEY || '').trim()
  if (!openaiKey) return null

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${openaiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: SYSTEM_EXTRACTION_PROMPT },
          { role: 'user', content: text.slice(0, 20000) },
        ],
        response_format: { type: 'json_object' },
        temperature: 0.1,
      }),
    })

    if (response.ok) {
      const json = await response.json()
      const content = json.choices?.[0]?.message?.content
      if (content) {
        const parsed = JSON.parse(content)
        return normalizeParsedData(parsed, text)
      }
    }
  } catch (err) {
    console.warn('OpenAI fallback parser error:', err)
  }

  return null
}

/**
 * Intelligent Heuristic & Regex Parser when no LLM key is configured.
 */
export function parseResumeHeuristically(text: string): ParsedResumeData {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)

  // 1. Email extraction
  const emailRegex = /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/
  const emailMatch = text.match(emailRegex)
  const email = emailMatch ? emailMatch[1].toLowerCase() : ''

  // 2. Phone extraction
  const phoneRegex = /(?:(?:\+?1\s*(?:[.-]\s*)?)?(?:\(\s*([2-9]1[02-9]|[2-9][02-8]1|[2-9][02-8][02-9])\s*\)|([2-9]1[02-9]|[2-9][02-8]1|[2-9][02-8][02-9]))\s*(?:[.-]\s*)?)?([2-9]1[02-9]|[2-9][02-9]1|[2-9][02-9]{2})\s*(?:[.-]\s*)?([0-9]{4})(?:\s*(?:#|x\.?|ext\.?|extension)\s*(\d+))?|(?:\+\d{1,3}[\s-]?)?\(?\d{3,4}\)?[\s.-]?\d{3,4}[\s.-]?\d{3,4}/
  const phoneMatch = text.match(phoneRegex)
  const phone = phoneMatch ? phoneMatch[0].trim() : ''

  // 3. Links extraction
  const linkedInMatch = text.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/([a-zA-Z0-9_-]+)/i)
  const linkedIn = linkedInMatch ? (linkedInMatch[0].startsWith('http') ? linkedInMatch[0] : `https://${linkedInMatch[0]}`) : ''

  const gitHubMatch = text.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/([a-zA-Z0-9_-]+)/i)
  const gitHub = gitHubMatch ? (gitHubMatch[0].startsWith('http') ? gitHubMatch[0] : `https://${gitHubMatch[0]}`) : ''

  const portfolioMatch = text.match(/(?:https?:\/\/)?([a-zA-Z0-9.-]+\.(?:com|dev|io|me|app))(\/[a-zA-Z0-9_.-]*)?/i)
  const website = portfolioMatch && !portfolioMatch[0].includes('linkedin') && !portfolioMatch[0].includes('github')
    ? (portfolioMatch[0].startsWith('http') ? portfolioMatch[0] : `https://${portfolioMatch[0]}`)
    : ''

  // 4. Candidate Name: usually the first prominent line without email/phone/urls
  let fullName = ''
  for (let i = 0; i < Math.min(lines.length, 5); i++) {
    const line = lines[i]
    if (
      line.length > 2 &&
      line.length < 50 &&
      !line.includes('@') &&
      !line.includes('http') &&
      !line.includes('.com') &&
      !line.match(/\d{3}/) &&
      !line.toLowerCase().includes('resume') &&
      !line.toLowerCase().includes('curriculum')
    ) {
      fullName = line.replace(/[^a-zA-Z\s.'-]/g, '').trim()
      break
    }
  }

  // 5. Section segmentation
  const sectionKeywords: Record<string, RegExp> = {
    summary: /^(professional summary|summary|objective|profile|about me|career objective)/i,
    experience: /^(work experience|experience|employment history|professional experience|work history)/i,
    education: /^(education|academic background|academic qualifications|degrees)/i,
    skills: /^(skills|technical skills|technologies|core competencies|areas of expertise|tools & technologies)/i,
    projects: /^(projects|personal projects|technical projects|key projects)/i,
    certifications: /^(certifications|licenses|certifications & licenses|courses)/i,
  }

  const sections: Record<string, string[]> = {
    summary: [],
    experience: [],
    education: [],
    skills: [],
    projects: [],
    certifications: [],
    other: [],
  }

  let currentSection = 'other'

  for (const line of lines) {
    const matchedSection = Object.entries(sectionKeywords).find(([, regex]) => regex.test(line))
    if (matchedSection) {
      currentSection = matchedSection[0]
      continue
    }
    if (currentSection) {
      sections[currentSection].push(line)
    }
  }

  // 6. Professional Summary
  const summary = sections.summary.length > 0
    ? sections.summary.slice(0, 5).join(' ')
    : lines.slice(1, 4).filter((l) => l.length > 30 && !l.includes('@')).join(' ')

  // 7. Headline
  let headline = ''
  const headlineCandidate = lines.find((l, idx) =>
    idx > 0 &&
    idx < 4 &&
    l.length < 60 &&
    (l.toLowerCase().includes('engineer') ||
      l.toLowerCase().includes('developer') ||
      l.toLowerCase().includes('manager') ||
      l.toLowerCase().includes('designer') ||
      l.toLowerCase().includes('specialist'))
  )
  if (headlineCandidate) {
    headline = headlineCandidate
  } else if (sections.experience.length > 0) {
    headline = sections.experience[0].slice(0, 50)
  }

  // 8. Location extraction heuristic
  let location = ''
  const locationLine = lines.slice(0, 8).find((l) =>
    /[A-Z][a-zA-Z]+,\s*[A-Z]{2}/.test(l) ||
    /Remote|San Francisco|New York|London|Bengaluru|Seattle|Austin|Toronto|Berlin/i.test(l)
  )
  if (locationLine) {
    const locMatch = locationLine.match(/([A-Z][a-zA-Z\s]+,\s*[A-Z]{2,}|Remote|[A-Za-z\s]+,\s*[A-Za-z\s]+)/)
    location = locMatch ? locMatch[0].trim() : locationLine.slice(0, 40)
  }

  // 9. Skills extraction
  const detectedSkills = new Set<string>()
  for (const skill of KNOWN_SKILLS) {
    const regex = new RegExp(`\\b${skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i')
    if (regex.test(text)) {
      detectedSkills.add(skill)
    }
  }
  for (const skillLine of sections.skills) {
    const tokens = skillLine.split(/[,|•·;]/).map((s) => s.trim()).filter((s) => s.length > 1 && s.length < 35)
    tokens.forEach((t) => {
      if (!t.toLowerCase().includes('skills') && !t.includes(':')) {
        detectedSkills.add(t)
      }
    })
  }

  // 10. Work experience parsing
  const experience: WorkExperience[] = []
  if (sections.experience.length > 0) {
    const expLines = sections.experience
    let currentExp: Partial<WorkExperience> | null = null

    for (let i = 0; i < expLines.length; i++) {
      const line = expLines[i]
      const isDateLine = /(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|20\d\d|19\d\d)\s*[-–—to]+\s*(?:Present|Current|20\d\d|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/i.test(line)
      const isBullet = line.startsWith('•') || line.startsWith('-') || line.startsWith('*') || line.startsWith('–')

      if ((isDateLine || (!isBullet && line.length < 60 && i < expLines.length - 1 && !line.startsWith(' '))) && !isBullet) {
        if (currentExp && (currentExp.company || currentExp.title)) {
          experience.push({
            id: `exp-${experience.length + 1}`,
            company: currentExp.company || 'Company',
            title: currentExp.title || 'Role',
            location: currentExp.location || '',
            startDate: currentExp.startDate || '',
            endDate: currentExp.endDate || '',
            current: currentExp.current || false,
            bullets: currentExp.bullets || [],
          })
        }

        const parts = line.split(/[|–—–-]/).map((p) => p.trim())
        currentExp = {
          title: parts[0] || 'Software Engineer',
          company: parts[1] || 'Company',
          bullets: [],
        }

        if (isDateLine) {
          const dateMatch = line.match(/(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)?\s*\d{4}\s*[-–—to]+\s*(Present|Current|\w+\s*\d{4})/i)
          if (dateMatch) {
            currentExp.startDate = dateMatch[0].split(/[-–—to]+/)[0]?.trim()
            currentExp.endDate = dateMatch[0].split(/[-–—to]+/)[1]?.trim()
            currentExp.current = /Present|Current/i.test(currentExp.endDate || '')
          }
        }
      } else if (isBullet && currentExp) {
        const cleanedBullet = line.replace(/^[•\-*–—]\s*/, '').trim()
        if (cleanedBullet.length > 5) {
          currentExp.bullets = currentExp.bullets || []
          currentExp.bullets.push(cleanedBullet)
        }
      } else if (currentExp && line.length > 20) {
        currentExp.bullets = currentExp.bullets || []
        currentExp.bullets.push(line)
      }
    }

    if (currentExp && (currentExp.company || currentExp.title)) {
      experience.push({
        id: `exp-${experience.length + 1}`,
        company: currentExp.company || 'Company',
        title: currentExp.title || 'Role',
        location: currentExp.location || '',
        startDate: currentExp.startDate || '',
        endDate: currentExp.endDate || '',
        current: currentExp.current || false,
        bullets: currentExp.bullets || [],
      })
    }
  }

  // 11. Education parsing
  const education: Education[] = []
  if (sections.education.length > 0) {
    const eduLines = sections.education
    let currentEdu: Partial<Education> | null = null

    for (const line of eduLines) {
      const isDegree = /(Bachelor|Master|B\.S\.|M\.S\.|B\.Tech|M\.Tech|Ph\.D|Associate|Diploma)/i.test(line)
      const isUniversity = /(University|College|Institute|School|Academy)/i.test(line)
      const isDate = /(20\d\d|19\d\d)/.test(line)

      if (isUniversity || isDegree) {
        if (currentEdu && (currentEdu.institution || currentEdu.degree)) {
          education.push({
            id: `edu-${education.length + 1}`,
            institution: currentEdu.institution || 'University',
            degree: currentEdu.degree || 'Degree',
            fieldOfStudy: currentEdu.fieldOfStudy || '',
            startDate: currentEdu.startDate || '',
            endDate: currentEdu.endDate || '',
            details: currentEdu.details || '',
          })
        }
        currentEdu = {
          institution: isUniversity ? line : '',
          degree: isDegree ? line : '',
        }
      } else if (currentEdu && isDate) {
        currentEdu.endDate = line.match(/(20\d\d|19\d\d)/)?.[0] || ''
      } else if (currentEdu) {
        currentEdu.details = (currentEdu.details ? `${currentEdu.details} ` : '') + line
      }
    }

    if (currentEdu && (currentEdu.institution || currentEdu.degree)) {
      education.push({
        id: `edu-${education.length + 1}`,
        institution: currentEdu.institution || 'University',
        degree: currentEdu.degree || 'Degree',
        fieldOfStudy: currentEdu.fieldOfStudy || '',
        startDate: currentEdu.startDate || '',
        endDate: currentEdu.endDate || '',
        details: currentEdu.details || '',
      })
    }
  }

  // 12. Projects parsing
  const projects: Project[] = []
  if (sections.projects.length > 0) {
    const projLines = sections.projects
    let currentProj: Partial<Project> | null = null

    for (const line of projLines) {
      if (line.length < 60 && !line.startsWith('•') && !line.startsWith('-')) {
        if (currentProj && currentProj.title) {
          projects.push({
            id: `proj-${projects.length + 1}`,
            title: currentProj.title,
            description: currentProj.description || '',
            techStack: currentProj.techStack || [],
          })
        }
        currentProj = {
          title: line.replace(/^[•\-*]\s*/, '').trim(),
          description: '',
          techStack: [],
        }
      } else if (currentProj) {
        const cleaned = line.replace(/^[•\-*]\s*/, '').trim()
        currentProj.description = (currentProj.description ? `${currentProj.description} ` : '') + cleaned
      }
    }

    if (currentProj && currentProj.title) {
      projects.push({
        id: `proj-${projects.length + 1}`,
        title: currentProj.title,
        description: currentProj.description || '',
        techStack: currentProj.techStack || [],
      })
    }
  }

  // 13. Certifications parsing
  const certifications: Certification[] = []
  if (sections.certifications.length > 0) {
    for (const line of sections.certifications) {
      const cleaned = line.replace(/^[•\-*]\s*/, '').trim()
      if (cleaned.length > 3) {
        certifications.push({
          id: `cert-${certifications.length + 1}`,
          name: cleaned,
        })
      }
    }
  }

  return {
    fullName: fullName || 'Candidate',
    email,
    phone,
    location,
    headline: headline || 'Professional',
    summary: summary || '',
    website,
    linkedIn,
    gitHub,
    portfolio: website,
    skills: Array.from(detectedSkills),
    experience,
    education,
    projects,
    certifications,
    rawText: text,
  }
}

function normalizeParsedData(raw: Partial<ParsedResumeData>, fullText: string): ParsedResumeData {
  const fallback = parseResumeHeuristically(fullText)

  const normalized: ParsedResumeData = {
    fullName: raw.fullName?.trim() || fallback.fullName,
    email: raw.email?.trim() || fallback.email,
    phone: raw.phone?.trim() || fallback.phone,
    location: raw.location?.trim() || fallback.location,
    headline: raw.headline?.trim() || fallback.headline,
    summary: raw.summary?.trim() || fallback.summary,
    website: raw.website || fallback.website,
    linkedIn: raw.linkedIn || fallback.linkedIn,
    gitHub: raw.gitHub || fallback.gitHub,
    portfolio: raw.portfolio || fallback.portfolio,
    skills: Array.isArray(raw.skills) && raw.skills.length > 0 ? raw.skills : fallback.skills,
    experience: Array.isArray(raw.experience) && raw.experience.length > 0
      ? raw.experience.map((e, idx) => ({
          id: e.id || `exp-${idx + 1}`,
          company: e.company || 'Company',
          title: e.title || 'Role',
          location: e.location || '',
          startDate: e.startDate || '',
          endDate: e.endDate || '',
          current: !!e.current,
          description: e.description || '',
          bullets: Array.isArray(e.bullets)
            ? e.bullets.filter(Boolean)
            : (e.description ? [e.description] : []),
        }))
      : fallback.experience,
    education: Array.isArray(raw.education) && raw.education.length > 0
      ? raw.education.map((ed, idx) => ({
          id: ed.id || `edu-${idx + 1}`,
          institution: ed.institution || 'University',
          degree: ed.degree || 'Degree',
          fieldOfStudy: ed.fieldOfStudy || '',
          startDate: ed.startDate || '',
          endDate: ed.endDate || '',
          gpa: ed.gpa || '',
          details: ed.details || '',
        }))
      : fallback.education,
    projects: Array.isArray(raw.projects) && raw.projects.length > 0
      ? raw.projects.map((p, idx) => ({
          id: p.id || `proj-${idx + 1}`,
          title: p.title || 'Project',
          description: p.description || '',
          link: p.link || '',
          techStack: Array.isArray(p.techStack) ? p.techStack : [],
        }))
      : fallback.projects,
    certifications: Array.isArray(raw.certifications) && raw.certifications.length > 0
      ? raw.certifications.map((c, idx) => ({
          id: c.id || `cert-${idx + 1}`,
          name: c.name || 'Certificate',
          issuer: c.issuer || '',
          issueDate: c.issueDate || '',
          credentialUrl: c.credentialUrl || '',
        }))
      : fallback.certifications,
    rawText: fullText,
  }

  return sanitizeForPostgres(normalized)
}

/**
 * Main parser entry point: extracts text, invokes Gemini multimodal/text AI, and falls back gracefully.
 */
export async function parseResume(buffer: Buffer, fileName: string, mimeType: string): Promise<ParsedResumeData> {
  let text = ''
  try {
    text = await extractTextFromFileBuffer(buffer, fileName, mimeType)
  } catch (err) {
    console.warn('Text extraction warning:', err)
  }

  // 1. Primary AI Pipeline: Google Gemini API (Multimodal PDF + Deep Context)
  const geminiResult = await parseWithGemini(buffer, fileName, mimeType, text)
  if (geminiResult) {
    return sanitizeForPostgres(geminiResult)
  }

  // 2. Secondary AI Pipeline: OpenAI if configured
  if (text && text.trim().length > 0) {
    const openAiResult = await parseWithOpenAI(text)
    if (openAiResult) {
      return sanitizeForPostgres(openAiResult)
    }
  }

  // 3. Built-in Intelligence Pipeline: Heuristic pattern extractor
  if (text && text.trim().length > 0) {
    return sanitizeForPostgres(parseResumeHeuristically(text))
  }

  // 4. Scanned PDF / empty text fallback: baseline record rather than crashing the upload process
  const baseName = fileName.replace(/\.[^/.]+$/, '').replace(/[_-]/g, ' ')
  return sanitizeForPostgres({
    fullName: baseName || 'Candidate',
    email: '',
    phone: '',
    location: '',
    headline: 'Candidate',
    summary: 'Resume document: ' + fileName + '. Please review your profile fields below.',
    website: '',
    linkedIn: '',
    gitHub: '',
    portfolio: '',
    skills: [],
    experience: [],
    education: [],
    projects: [],
    certifications: [],
    rawText: '',
  })
}
