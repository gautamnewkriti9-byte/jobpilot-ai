
"use client"
import { useState, useRef } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { jobsApi, applicationsApi } from "@/lib/api"
import type { Job } from "@/types"
import { cn, getScoreColor, JOB_SOURCE_CONFIG, formatSalary } from "@/lib/utils"
import { CheckCircle2, X, Zap, MapPin, Building2, DollarSign, Star, RotateCcw } from "lucide-react"
import toast from "react-hot-toast"

export default function SwipePage() {
  const qc = useQueryClient()
  const [currentIndex, setCurrentIndex] = useState(0)
  const [applied, setApplied] = useState(0)
  const [skipped, setSkipped] = useState(0)
  const [history, setHistory] = useState<{job: Job, action: string}[]>([])
  const [dragging, setDragging] = useState(false)
  const [dragX, setDragX] = useState(0)
  const [dragY, setDragY] = useState(0)
  const startX = useRef(0)
  const startY = useRef(0)
  const cardRef = useRef<HTMLDivElement>(null)

  const { data, isLoading } = useQuery({
    queryKey: ["jobs", "swipe"],
    queryFn: () => jobsApi.getMatches({ limit: 100, sort_by: "matchScore" }).then(r => r.data.data.data as Job[]),
  })

  const applyMutation = useMutation({
    mutationFn: (jobId: string) => applicationsApi.create({ job_id: jobId, status: "APPLIED" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["applications"] }),
  })

  const saveMutation = useMutation({
    mutationFn: (jobId: string) => jobsApi.save(jobId),
  })

  const jobs = data || []
  const currentJob = jobs[currentIndex]
  const nextJob = jobs[currentIndex + 1]
  const hasMore = currentIndex < jobs.length

  function handleApply() {
    if (!currentJob) return
    // Save to applications tracker
    applyMutation.mutate(currentJob.id)
    setHistory(h => [...h, { job: currentJob, action: "applied" }])
    setApplied(a => a + 1)
    // Open real job URL in new tab - extension will auto-fill
    window.open(currentJob.source_url, "_blank")
    toast.success(`Opening ${currentJob.company} — extension will auto-fill! 🚀`)
    nextCard()
  }

  function handleSkip() {
    if (!currentJob) return
    setHistory(h => [...h, { job: currentJob, action: "skipped" }])
    setSkipped(s => s + 1)
    nextCard()
  }

  function handleSave() {
    if (!currentJob) return
    saveMutation.mutate(currentJob.id)
    setHistory(h => [...h, { job: currentJob, action: "saved" }])
    toast.success("Saved for later!")
    nextCard()
  }

  function handleUndo() {
    if (history.length === 0 || currentIndex === 0) return
    setCurrentIndex(i => i - 1)
    const last = history[history.length - 1]
    if (last.action === "applied") setApplied(a => a - 1)
    if (last.action === "skipped") setSkipped(s => s - 1)
    setHistory(h => h.slice(0, -1))
    toast("Undone!", { icon: "↩️" })
  }

  function nextCard() {
    setDragX(0)
    setDragY(0)
    setCurrentIndex(i => i + 1)
  }

  // Touch/Mouse drag handlers
  function onDragStart(clientX: number, clientY: number) {
    startX.current = clientX
    startY.current = clientY
    setDragging(true)
  }

  function onDragMove(clientX: number, clientY: number) {
    if (!dragging) return
    setDragX(clientX - startX.current)
    setDragY(clientY - startY.current)
  }

  function onDragEnd() {
    setDragging(false)
    if (dragX > 100) handleApply()
    else if (dragX < -100) handleSkip()
    else { setDragX(0); setDragY(0) }
  }

  const rotation = dragX * 0.08
  const opacity = Math.max(0, 1 - Math.abs(dragX) / 400)
  const showApply = dragX > 40
  const showSkip = dragX < -40

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-[80vh]">
        <div className="shimmer w-80 h-[480px] rounded-3xl" />
        <p className="text-muted-foreground mt-4 text-sm">Loading jobs...</p>
      </div>
    )
  }

  if (!hasMore || jobs.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-[80vh] text-center">
        <div className="text-6xl mb-4">🎉</div>
        <h2 className="text-2xl font-bold mb-2">You are done!</h2>
        <p className="text-muted-foreground mb-6">
          Applied: <strong className="text-emerald-500">{applied}</strong> · 
          Skipped: <strong className="text-red-400">{skipped}</strong>
        </p>
        <button onClick={() => { setCurrentIndex(0); setApplied(0); setSkipped(0); setHistory([]) }}
          className="px-6 py-3 bg-primary text-primary-foreground rounded-xl font-semibold hover:bg-primary/90 transition-all">
          Start Over
        </button>
      </div>
    )
  }

  return (
    <div className="flex flex-col items-center justify-start pt-4 min-h-[80vh]">
      {/* Header stats */}
      <div className="flex items-center gap-6 mb-6 text-sm">
        <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-semibold">
          <CheckCircle2 className="w-4 h-4" /> {applied} Applied
        </div>
        <div className="text-muted-foreground font-medium">
          {currentIndex + 1} / {jobs.length}
        </div>
        <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-red-50 dark:bg-red-500/10 text-red-500 font-semibold">
          <X className="w-4 h-4" /> {skipped} Skipped
        </div>
      </div>

      {/* Progress bar */}
      <div className="w-80 h-1.5 bg-muted rounded-full mb-6 overflow-hidden">
        <div className="h-full bg-primary rounded-full transition-all duration-300"
          style={{ width: `${(currentIndex / jobs.length) * 100}%` }} />
      </div>

      {/* Card stack */}
      <div className="relative w-80 h-[480px] mb-8">
        {/* Next card (behind) */}
        {nextJob && (
          <div className="absolute inset-0 bg-card rounded-3xl border border-border shadow-lg transform scale-95 translate-y-4 z-0" />
        )}

        {/* Current card */}
        {currentJob && (
          <div
            ref={cardRef}
            className="absolute inset-0 bg-card rounded-3xl border border-border shadow-xl z-10 cursor-grab active:cursor-grabbing select-none overflow-hidden"
            style={{
              transform: `translateX(${dragX}px) translateY(${dragY * 0.3}px) rotate(${rotation}deg)`,
              transition: dragging ? "none" : "transform 0.3s ease",
            }}
            onMouseDown={e => onDragStart(e.clientX, e.clientY)}
            onMouseMove={e => onDragMove(e.clientX, e.clientY)}
            onMouseUp={onDragEnd}
            onMouseLeave={onDragEnd}
            onTouchStart={e => onDragStart(e.touches[0].clientX, e.touches[0].clientY)}
            onTouchMove={e => onDragMove(e.touches[0].clientX, e.touches[0].clientY)}
            onTouchEnd={onDragEnd}
          >
            {/* Apply overlay */}
            <div className={cn(
              "absolute inset-0 bg-emerald-500/20 border-4 border-emerald-500 rounded-3xl z-20 flex items-center justify-center transition-opacity",
              showApply ? "opacity-100" : "opacity-0"
            )}>
              <div className="bg-emerald-500 text-white px-6 py-3 rounded-2xl font-bold text-xl rotate-[-12deg]">
                ✓ APPLY
              </div>
            </div>

            {/* Skip overlay */}
            <div className={cn(
              "absolute inset-0 bg-red-500/20 border-4 border-red-500 rounded-3xl z-20 flex items-center justify-center transition-opacity",
              showSkip ? "opacity-100" : "opacity-0"
            )}>
              <div className="bg-red-500 text-white px-6 py-3 rounded-2xl font-bold text-xl rotate-[12deg]">
                ✗ SKIP
              </div>
            </div>

            {/* Card content */}
            <div className="p-6 h-full flex flex-col">
              {/* Company header */}
              <div className="flex items-start gap-3 mb-4">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 border border-border flex items-center justify-center text-2xl font-bold shrink-0">
                  {currentJob.company[0]}
                </div>
                <div className="flex-1 min-w-0">
                  <h2 className="font-bold text-base leading-tight">{currentJob.title}</h2>
                  <p className="text-muted-foreground text-sm mt-0.5 flex items-center gap-1">
                    <Building2 className="w-3 h-3" />{currentJob.company}
                  </p>
                </div>
                {currentJob.match_score && (
                  <div className={cn("text-lg font-black", getScoreColor(currentJob.match_score))}>
                    {currentJob.match_score}%
                  </div>
                )}
              </div>

              {/* Match score bar */}
              {currentJob.match_score && (
                <div className="mb-4">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-muted-foreground">Match Score</span>
                    <span className={cn("font-semibold", getScoreColor(currentJob.match_score))}>
                      {currentJob.match_score >= 80 ? "Excellent" : currentJob.match_score >= 60 ? "Good" : "Fair"}
                    </span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div className={cn("h-full rounded-full transition-all",
                      currentJob.match_score >= 80 ? "bg-emerald-500" :
                      currentJob.match_score >= 60 ? "bg-amber-500" : "bg-red-500"
                    )} style={{ width: `${currentJob.match_score}%` }} />
                  </div>
                </div>
              )}

              {/* Job details */}
              <div className="space-y-2 mb-4">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  <span>{currentJob.location} · {currentJob.location_type}</span>
                </div>
                {(currentJob.salary_min || currentJob.salary_max) && (
                  <div className="flex items-center gap-2 text-sm text-emerald-600 dark:text-emerald-400 font-medium">
                    <DollarSign className="w-3.5 h-3.5 shrink-0" />
                    <span>{formatSalary(currentJob.salary_min, currentJob.salary_max, currentJob.currency)}</span>
                  </div>
                )}
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Zap className="w-3.5 h-3.5 shrink-0" />
                  <span>{JOB_SOURCE_CONFIG[currentJob.source]?.label} · {currentJob.job_type}</span>
                </div>
              </div>

              {/* Skills */}
              {currentJob.skills?.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mb-4">
                  {currentJob.skills.slice(0, 6).map(s => (
                    <span key={s} className="text-xs px-2.5 py-1 rounded-full bg-primary/10 text-primary font-medium">
                      {s}
                    </span>
                  ))}
                </div>
              )}

              {/* Description */}
              <div className="flex-1 overflow-hidden">
                <p className="text-xs text-muted-foreground leading-relaxed line-clamp-4">
                  {currentJob.description}
                </p>
              </div>

              {/* Swipe hint */}
              <div className="flex justify-between text-xs text-muted-foreground/40 mt-3 pt-3 border-t border-border">
                <span>← Swipe left to skip</span>
                <span>Swipe right to apply →</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Action buttons */}
      <div className="flex items-center gap-4">
        <button onClick={handleUndo} disabled={history.length === 0}
          className="w-12 h-12 rounded-full bg-card border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-primary/50 transition-all disabled:opacity-30 shadow-md">
          <RotateCcw className="w-4 h-4" />
        </button>

        <button onClick={handleSkip}
          className="w-16 h-16 rounded-full bg-red-50 dark:bg-red-500/10 border-2 border-red-300 dark:border-red-500/30 flex items-center justify-center text-red-500 hover:bg-red-100 dark:hover:bg-red-500/20 transition-all shadow-lg hover:scale-110 active:scale-95">
          <X className="w-7 h-7" />
        </button>

        <button onClick={handleSave}
          className="w-12 h-12 rounded-full bg-amber-50 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/30 flex items-center justify-center text-amber-500 hover:bg-amber-100 transition-all shadow-md hover:scale-110">
          <Star className="w-4 h-4" />
        </button>

        <button onClick={handleApply}
          className="w-16 h-16 rounded-full bg-emerald-50 dark:bg-emerald-500/10 border-2 border-emerald-300 dark:border-emerald-500/30 flex items-center justify-center text-emerald-500 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 transition-all shadow-lg hover:scale-110 active:scale-95">
          <CheckCircle2 className="w-7 h-7" />
        </button>

        <button onClick={() => window.open(currentJob?.source_url, "_blank")}
          className="w-12 h-12 rounded-full bg-card border border-border flex items-center justify-center text-muted-foreground hover:text-primary hover:border-primary/50 transition-all shadow-md">
          <Zap className="w-4 h-4" />
        </button>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-6 mt-4 text-xs text-muted-foreground">
        <span>↩️ Undo</span>
        <span className="text-red-400">✗ Skip</span>
        <span className="text-amber-400">★ Save</span>
        <span className="text-emerald-400">✓ Apply</span>
        <span className="text-primary">⚡ Open</span>
      </div>
    </div>
  )
}
