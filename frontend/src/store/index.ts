"use client"
import { create } from "zustand"
import { persist } from "zustand/middleware"
import type { User, Resume, Job, Application } from "@/types"

interface AuthStore {
  user: User | null
  token: string | null
  isAuthenticated: boolean
  setUser: (user: User | null) => void
  setToken: (token: string | null) => void
  logout: () => void
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      setUser: (user) => set({ user, isAuthenticated: !!user }),
      setToken: (token) => {
        set({ token })
        if (token) localStorage.setItem("jobpilot_token", token)
        else localStorage.removeItem("jobpilot_token")
      },
      logout: () => {
        localStorage.removeItem("jobpilot_token")
        set({ user: null, token: null, isAuthenticated: false })
      },
    }),
    { name: "jobpilot-auth", partialize: (s) => ({ token: s.token }) }
  )
)

interface JobsStore {
  selectedJob: Job | null
  savedJobs: Set<string>
  setSelectedJob: (job: Job | null) => void
  toggleSavedJob: (jobId: string) => void
}

export const useJobsStore = create<JobsStore>()((set) => ({
  selectedJob: null,
  savedJobs: new Set(),
  setSelectedJob: (selectedJob) => set({ selectedJob }),
  toggleSavedJob: (jobId) => set((s) => {
    const savedJobs = new Set(s.savedJobs)
    savedJobs.has(jobId) ? savedJobs.delete(jobId) : savedJobs.add(jobId)
    return { savedJobs }
  }),
}))

interface ResumeStore {
  isUploading: boolean
  uploadProgress: number
  setUploading: (v: boolean) => void
  setUploadProgress: (v: number) => void
}

export const useResumeStore = create<ResumeStore>()((set) => ({
  isUploading: false,
  uploadProgress: 0,
  setUploading: (isUploading) => set({ isUploading }),
  setUploadProgress: (uploadProgress) => set({ uploadProgress }),
}))

interface UIStore {
  sidebarCollapsed: boolean
  theme: string
  toggleSidebar: () => void
  setTheme: (theme: string) => void
}

export const useUIStore = create<UIStore>()(
  persist(
    (set) => ({
      sidebarCollapsed: false,
      theme: "light",
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setTheme: (theme) => set({ theme }),
    }),
    { name: "jobpilot-ui", partialize: (s) => ({ theme: s.theme, sidebarCollapsed: s.sidebarCollapsed }) }
  )
)
