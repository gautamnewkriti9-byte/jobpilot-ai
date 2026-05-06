export interface User {
  id: string
  email: string
  name?: string | null
  image?: string | null
  created_at: string
}

export interface Resume {
  id: string
  user_id: string
  name: string
  original_name: string
  file_url: string
  file_size: number
  mime_type: string
  is_default: boolean
  parsed_data?: Record<string, unknown>
  skills: string[]
  experience: Record<string, unknown>[]
  education: Record<string, unknown>[]
  summary?: string
  keywords: string[]
  ats_score?: number
  created_at: string
  updated_at: string
}

export interface JobMatch {
  id: string
  job_id: string
  overall_score: number
  skills_score: number
  experience_score: number
  location_score: number
  salary_score: number
  matched_skills: string[]
  missing_skills: string[]
  strengths: string[]
  weaknesses: string[]
  ai_insights?: string
  recommendation?: string
}

export interface Job {
  id: string
  source_id: string
  source: string
  source_url: string
  title: string
  company: string
  company_logo?: string
  location: string
  location_type: string
  description: string
  salary_min?: number
  salary_max?: number
  currency: string
  job_type: string
  experience_level?: string
  skills: string[]
  keywords: string[]
  posted_at?: string
  fetched_at: string
  is_active: boolean
  match_score?: number
  job_match?: JobMatch
}

export interface Application {
  id: string
  user_id: string
  job_id: string
  status: string
  applied_at?: string
  notes?: string
  auto_fill_status?: string
  created_at: string
  updated_at: string
  job?: Job
}

export interface CoverLetter {
  id: string
  user_id: string
  job_id?: string
  title: string
  content: string
  tone: string
  version: number
  is_favorite: boolean
  created_at: string
}

export type ApplicationStatus = "SAVED" | "APPLYING" | "APPLIED" | "SCREENING" | "INTERVIEW" | "TECHNICAL" | "OFFER" | "REJECTED" | "WITHDRAWN" | "GHOSTED"
export type JobSource = "LINKEDIN" | "INDEED" | "NAUKRI" | "FOUNDIT" | "MANUAL"
export type RemoteType = "REMOTE" | "ONSITE" | "HYBRID"
export type JobType = "FULLTIME" | "PARTTIME" | "CONTRACT" | "FREELANCE" | "INTERNSHIP"
export type ExperienceLevel = "INTERN" | "ENTRY" | "MID" | "SENIOR" | "LEAD" | "EXECUTIVE"

export interface JobFilters {
  query?: string
  location?: string
  jobType?: string[]
  locationType?: string[]
  source?: string[]
  salaryMin?: number
  salaryMax?: number
  experienceLevel?: string[]
  minMatchScore?: number
  sortBy?: string
  sortOrder?: string
  page?: number
  limit?: number
}

export interface DashboardStats {
  total_applications: number
  applications_this_week: number
  response_rate: number
  interview_rate: number
  offer_rate: number
  saved_jobs: number
  avg_match_score: number
  applications_by_status: { status: string; count: number; percentage: number }[]
}
