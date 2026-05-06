"use client"
import { useState, useCallback } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { jobsApi } from "@/lib/api"
import { useJobsStore } from "@/store"
import { SlidersHorizontal, Download, Loader2, Bookmark, BookmarkCheck, ExternalLink, MapPin, Clock, Building2 } from "lucide-react"
import { cn, getScoreColor, JOB_SOURCE_CONFIG, REMOTE_TYPE_CONFIG, formatSalary, timeAgo } from "@/lib/utils"
import type { Job } from "@/types"
import toast from "react-hot-toast"

function JobCard({ job, isSelected, onClick }: { job: Job; isSelected: boolean; onClick: () => void }) {
  const { savedJobs, toggleSavedJob } = useJobsStore()
  const qc = useQueryClient()
  const isSaved = savedJobs.has(job.id)
  const score = job.match_score || 0

  const saveMutation = useMutation({
    mutationFn: () => isSaved ? jobsApi.unsave(job.id) : jobsApi.save(job.id),
    onSuccess: () => { toggleSavedJob(job.id); toast.success(isSaved ? "Removed" : "Saved!"); qc.invalidateQueries({ queryKey: ["applications"] }) },
  })

  return (
    <div onClick={onClick} className={cn("bg-card rounded-2xl border p-4 cursor-pointer transition-all hover:shadow-md group", isSelected ? "border-primary ring-1 ring-primary/20" : "border-border hover:border-primary/30 hover:-translate-y-0.5")}>
      <div className="flex items-start gap-3 mb-3">
        <div className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center text-base font-bold shrink-0">{job.company[0]}</div>
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold truncate text-sm group-hover:text-primary transition-colors">{job.title}</h3>
          <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5"><Building2 className="w-3 h-3" />{job.company}</p>
        </div>
        {score > 0 && (
          <div className="relative w-10 h-10 shrink-0">
            <svg className="w-10 h-10 -rotate-90" viewBox="0 0 36 36">
              <circle cx="18" cy="18" r="15.9" fill="none" stroke="hsl(var(--muted))" strokeWidth="3" />
              <circle cx="18" cy="18" r="15.9" fill="none" stroke={score >= 80 ? "#10b981" : score >= 60 ? "#f59e0b" : "#ef4444"} strokeWidth="3" strokeDasharray={`${score} ${100 - score}`} strokeLinecap="round" />
            </svg>
            <span className={cn("absolute inset-0 flex items-center justify-center text-xs font-bold", getScoreColor(score))}>{score}</span>
          </div>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5 mb-3">
        <span className="flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground"><MapPin className="w-2.5 h-2.5" />{job.location}</span>
        <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground">{REMOTE_TYPE_CONFIG[job.location_type]?.label}</span>
        {job.skills?.slice(0, 3).map(s => <span key={s} className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary font-medium">{s}</span>)}
      </div>
      <div className="flex items-center justify-between pt-2 border-t border-border/50">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground">{JOB_SOURCE_CONFIG[job.source]?.label}</span>
          {job.posted_at && <span className="text-xs text-muted-foreground flex items-center gap-1"><Clock className="w-3 h-3" />{timeAgo(job.posted_at)}</span>}
        </div>
        <div className="flex items-center gap-1">
          <button onClick={e => { e.stopPropagation(); saveMutation.mutate() }} className={cn("p-1.5 rounded-lg transition-all", isSaved ? "text-primary bg-primary/10" : "text-muted-foreground hover:text-primary hover:bg-primary/10")}>
            {isSaved ? <BookmarkCheck className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
          </button>
          <a href={job.source_url} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()} className="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all">
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>
  )
}

function AggregateModal({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient()
  const [query, setQuery] = useState("")
  const [sources, setSources] = useState(["LINKEDIN", "NAUKRI"])
  const mutation = useMutation({
    mutationFn: () => jobsApi.aggregate(query, sources),
    onSuccess: d => { toast.success(`Aggregated ${d.data.data.count} new jobs!`); qc.invalidateQueries({ queryKey: ["jobs"] }); onClose() },
    onError: () => toast.error("Failed to aggregate"),
  })
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-card rounded-2xl border border-border p-6 w-full max-w-md">
        <h3 className="font-semibold mb-4">Aggregate Jobs</h3>
        <div className="space-y-4">
          <div>
            <label className="text-xs font-medium text-muted-foreground block mb-1.5">Search query</label>
            <input value={query} onChange={e => setQuery(e.target.value)} placeholder="e.g. Senior React Developer" className="w-full px-3 py-2.5 rounded-xl bg-muted border border-border focus:border-primary focus:outline-none text-sm" />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground block mb-1.5">Sources</label>
            <div className="grid grid-cols-2 gap-2">
              {["LINKEDIN", "INDEED", "NAUKRI", "FOUNDIT"].map(src => (
                <button key={src} onClick={() => setSources(p => p.includes(src) ? p.filter(s => s !== src) : [...p, src])} className={cn("px-3 py-2 rounded-xl border text-sm font-medium transition-all", sources.includes(src) ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground")}>
                  {src}
                </button>
              ))}
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-border text-sm">Cancel</button>
            <button onClick={() => mutation.mutate()} disabled={mutation.isPending || !query} className="flex-1 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold disabled:opacity-60 flex items-center justify-center gap-2">
              {mutation.isPending ? <><Loader2 className="w-4 h-4 animate-spin" />Fetching...</> : "Fetch Jobs"}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function JobsPage() {
  const [showAggregate, setShowAggregate] = useState(false)
  const [sortBy, setSortBy] = useState("matchScore")
  const { selectedJob, setSelectedJob } = useJobsStore()

  const { data, isLoading } = useQuery({
    queryKey: ["jobs", sortBy],
    queryFn: () => jobsApi.getMatches({ sort_by: sortBy, limit: 30 }).then(r => r.data.data),
    placeholderData: p => p,
  })

  const jobs: Job[] = data?.data || []
  const total = data?.total || 0

  return (
    <div className="flex gap-6 h-[calc(100vh-7rem)]">
      {showAggregate && <AggregateModal onClose={() => setShowAggregate(false)} />}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <div className="flex items-center justify-between mb-4 shrink-0">
          <h1 className="text-lg font-semibold">{isLoading ? "Loading..." : `${total} jobs found`}</h1>
          <div className="flex items-center gap-2">
            <div className="flex gap-1">
              {[{ v: "matchScore", l: "🎯 Best Match" }, { v: "postedAt", l: "🕐 Newest" }].map(s => (
                <button key={s.v} onClick={() => setSortBy(s.v)} className={cn("px-3 py-1.5 rounded-lg text-xs font-medium transition-all", sortBy === s.v ? "bg-primary/10 text-primary border border-primary/20" : "text-muted-foreground hover:bg-muted")}>
                  {s.l}
                </button>
              ))}
            </div>
            <button onClick={() => setShowAggregate(true)} className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-card hover:border-primary/50 text-sm font-medium transition-all">
              <Download className="w-4 h-4" />Aggregate
            </button>
          </div>
        </div>
        <div className="flex flex-1 gap-4 min-h-0 overflow-hidden">
          <div className={cn("overflow-y-auto space-y-2 pr-1", selectedJob ? "w-96 shrink-0" : "flex-1")}>
            {isLoading ? Array.from({ length: 6 }).map((_, i) => <div key={i} className="shimmer h-36 rounded-2xl" />) :
              jobs.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-64 text-center">
                  <div className="text-4xl mb-3">🔍</div>
                  <p className="font-medium">No jobs yet</p>
                  <p className="text-sm text-muted-foreground mt-1">Click <strong>Aggregate</strong> to fetch jobs from job boards</p>
                </div>
              ) : jobs.map(job => <JobCard key={job.id} job={job} isSelected={selectedJob?.id === job.id} onClick={() => setSelectedJob(selectedJob?.id === job.id ? null : job)} />)
            }
          </div>
          {selectedJob && (
            <div className="flex-1 overflow-auto bg-card rounded-2xl border border-border p-5">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h2 className="font-bold text-lg">{selectedJob.title}</h2>
                  <p className="text-muted-foreground">{selectedJob.company} · {selectedJob.location}</p>
                </div>
                <button onClick={() => setSelectedJob(null)} className="text-muted-foreground hover:text-foreground text-xl">×</button>
              </div>
              {selectedJob.match_score && (
                <div className={cn("p-3 rounded-xl mb-4 border", selectedJob.match_score >= 80 ? "bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/20" : "bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/20")}>
                  <p className={cn("font-semibold", getScoreColor(selectedJob.match_score))}>Match Score: {selectedJob.match_score}%</p>
                </div>
              )}
              {selectedJob.skills?.length > 0 && (
                <div className="mb-4">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Skills</p>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedJob.skills.map(s => <span key={s} className="text-xs px-2.5 py-1 rounded-full bg-primary/10 text-primary font-medium">{s}</span>)}
                  </div>
                </div>
              )}
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Description</p>
                <p className="text-sm text-muted-foreground leading-relaxed">{selectedJob.description}</p>
              </div>
              <div className="mt-4 flex gap-2">
                <a href={selectedJob.source_url} target="_blank" rel="noopener noreferrer" className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-all">
                  Apply on {JOB_SOURCE_CONFIG[selectedJob.source]?.label} <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
