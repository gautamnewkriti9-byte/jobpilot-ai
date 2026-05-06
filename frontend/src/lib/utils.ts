import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"
import { formatDistanceToNow, format, parseISO } from "date-fns"
import type { ApplicationStatus, JobSource, RemoteType, JobType } from "@/types"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function timeAgo(date: string | Date): string {
  const d = typeof date === "string" ? parseISO(date) : date
  return formatDistanceToNow(d, { addSuffix: true })
}

export function formatDate(date: string | Date, pattern = "MMM d, yyyy"): string {
  const d = typeof date === "string" ? parseISO(date) : date
  return format(d, pattern)
}

export function formatSalary(min?: number, max?: number, currency = "INR"): string {
  if (!min && !max) return "Not disclosed"
  const fmt = new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 0 })
  if (min && max) return `${fmt.format(min)} - ${fmt.format(max)}`
  if (min) return `${fmt.format(min)}+`
  return `Up to ${fmt.format(max!)}`
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function formatNumber(n: number): string {
  return new Intl.NumberFormat("en-IN").format(n)
}

export function getScoreColor(score: number): string {
  if (score >= 80) return "text-emerald-500"
  if (score >= 60) return "text-amber-500"
  if (score >= 40) return "text-orange-500"
  return "text-red-500"
}

export function getScoreLabel(score: number): string {
  if (score >= 80) return "Excellent Match"
  if (score >= 60) return "Good Match"
  if (score >= 40) return "Fair Match"
  return "Low Match"
}

export const APPLICATION_STATUS_CONFIG: Record<string, { label: string; color: string; bgColor: string; icon: string }> = {
  SAVED: { label: "Saved", color: "text-amber-600", bgColor: "bg-amber-50", icon: "📌" },
  APPLYING: { label: "Applying", color: "text-blue-600", bgColor: "bg-blue-50", icon: "✏️" },
  APPLIED: { label: "Applied", color: "text-indigo-600", bgColor: "bg-indigo-50", icon: "📤" },
  SCREENING: { label: "Screening", color: "text-purple-600", bgColor: "bg-purple-50", icon: "🔍" },
  INTERVIEW: { label: "Interview", color: "text-violet-600", bgColor: "bg-violet-50", icon: "🎤" },
  TECHNICAL: { label: "Technical", color: "text-cyan-600", bgColor: "bg-cyan-50", icon: "💻" },
  OFFER: { label: "Offer", color: "text-emerald-600", bgColor: "bg-emerald-50", icon: "🎉" },
  REJECTED: { label: "Rejected", color: "text-red-600", bgColor: "bg-red-50", icon: "❌" },
  WITHDRAWN: { label: "Withdrawn", color: "text-gray-600", bgColor: "bg-gray-50", icon: "↩️" },
  GHOSTED: { label: "Ghosted", color: "text-slate-600", bgColor: "bg-slate-50", icon: "👻" },
}

export const JOB_SOURCE_CONFIG: Record<string, { label: string }> = {
  LINKEDIN: { label: "LinkedIn" },
  INDEED: { label: "Indeed" },
  NAUKRI: { label: "Naukri" },
  FOUNDIT: { label: "Foundit" },
  MANUAL: { label: "Manual" },
}

export const REMOTE_TYPE_CONFIG: Record<string, { label: string; icon: string }> = {
  REMOTE: { label: "Remote", icon: "🌍" },
  ONSITE: { label: "On-site", icon: "🏢" },
  HYBRID: { label: "Hybrid", icon: "🔄" },
}

export const JOB_TYPE_CONFIG: Record<string, { label: string }> = {
  FULLTIME: { label: "Full-time" },
  PARTTIME: { label: "Part-time" },
  CONTRACT: { label: "Contract" },
  FREELANCE: { label: "Freelance" },
  INTERNSHIP: { label: "Internship" },
}

export const ACCEPTED_RESUME_TYPES = ["application/pdf", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"]
export const MAX_RESUME_SIZE = 5 * 1024 * 1024
