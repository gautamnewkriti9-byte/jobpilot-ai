import axios from "axios"

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"

export const apiClient = axios.create({
  baseURL: `${API_BASE_URL}/api/v1`,
  headers: { "Content-Type": "application/json" },
  timeout: 30000,
})

apiClient.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("jobpilot_token")
    if (token) config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401 && typeof window !== "undefined") {
      localStorage.removeItem("jobpilot_token")
      window.location.href = "/auth/login"
    }
    return Promise.reject(error)
  }
)

export const authApi = {
  login: (email: string, password: string) => apiClient.post("/auth/login", { email, password }),
  register: (name: string, email: string, password: string) => apiClient.post("/auth/register", { name, email, password }),
  logout: () => apiClient.post("/auth/logout"),
  me: () => apiClient.get("/auth/me"),
}

export const resumeApi = {
  upload: (formData: FormData, onProgress?: (p: number) => void) => apiClient.post("/resumes/upload", formData, { headers: { "Content-Type": "multipart/form-data" }, onUploadProgress: (e) => { if (onProgress && e.total) onProgress(Math.round((e.loaded * 100) / e.total)) } }),
  list: () => apiClient.get("/resumes"),
  get: (id: string) => apiClient.get(`/resumes/${id}`),
  delete: (id: string) => apiClient.delete(`/resumes/${id}`),
  setDefault: (id: string) => apiClient.patch(`/resumes/${id}/default`),
  parse: (id: string) => apiClient.post(`/resumes/${id}/parse`),
  analyze: (id: string) => apiClient.post(`/resumes/${id}/analyze`),
  tailor: (resumeId: string, jobId: string) => apiClient.post("/resumes/tailor", { resumeId, jobId }),
}

export const jobsApi = {
  getMatches: (filters: Record<string, unknown>) => apiClient.get("/jobs/matches", { params: filters }),
  search: (filters: Record<string, unknown>) => apiClient.get("/jobs/search", { params: filters }),
  get: (id: string) => apiClient.get(`/jobs/${id}`),
  save: (jobId: string) => apiClient.post(`/jobs/${jobId}/save`),
  unsave: (jobId: string) => apiClient.delete(`/jobs/${jobId}/save`),
  aggregate: (query: string, sources?: string[]) => apiClient.post("/jobs/aggregate", { query, sources }),
}

export const applicationsApi = {
  list: (filters?: Record<string, unknown>) => apiClient.get("/applications", { params: filters }),
  get: (id: string) => apiClient.get(`/applications/${id}`),
  create: (data: Record<string, unknown>) => apiClient.post("/applications", data),
  updateStatus: (id: string, status: string) => apiClient.patch(`/applications/${id}/status`, { status }),
  update: (id: string, data: Record<string, unknown>) => apiClient.patch(`/applications/${id}`, data),
  delete: (id: string) => apiClient.delete(`/applications/${id}`),
  autoFill: (id: string) => apiClient.post(`/applications/${id}/autofill`),
}

export const coverLetterApi = {
  generate: (data: Record<string, unknown>) => apiClient.post("/cover-letters/generate", data),
  list: () => apiClient.get("/cover-letters"),
  get: (id: string) => apiClient.get(`/cover-letters/${id}`),
  update: (id: string, content: string) => apiClient.patch(`/cover-letters/${id}`, { content }),
  delete: (id: string) => apiClient.delete(`/cover-letters/${id}`),
  toggleFavorite: (id: string) => apiClient.patch(`/cover-letters/${id}/favorite`),
}

export const outreachApi = {
  generate: (data: Record<string, unknown>) => apiClient.post("/outreach/generate", data),
  list: () => apiClient.get("/outreach"),
  markSent: (id: string) => apiClient.patch(`/outreach/${id}/sent`),
  delete: (id: string) => apiClient.delete(`/outreach/${id}`),
}

export const analyticsApi = {
  dashboard: () => apiClient.get("/analytics/dashboard"),
}

export const preferencesApi = {
  get: () => apiClient.get("/preferences"),
  update: (data: Record<string, unknown>) => apiClient.patch("/preferences", data),
}
