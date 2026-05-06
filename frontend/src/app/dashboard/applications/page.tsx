"use client"
import { useState } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { applicationsApi } from "@/lib/api"
import { APPLICATION_STATUS_CONFIG, cn, timeAgo } from "@/lib/utils"
import type { Application, ApplicationStatus } from "@/types"
import { Plus, Trash2, MoreHorizontal } from "lucide-react"
import toast from "react-hot-toast"
import Link from "next/link"

const COLUMNS: ApplicationStatus[] = ["SAVED", "APPLIED", "SCREENING", "INTERVIEW", "TECHNICAL", "OFFER", "REJECTED"]

export default function ApplicationsPage() {
  const qc = useQueryClient()
  const [openMenu, setOpenMenu] = useState<string | null>(null)

  const { data, isLoading } = useQuery({
    queryKey: ["applications"],
    queryFn: () => applicationsApi.list().then(r => r.data.data.data as Application[]),
  })

  const apps = data || []

  const updateMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => applicationsApi.updateStatus(id, status),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["applications"] }); toast.success("Status updated") },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => applicationsApi.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["applications"] }); toast.success("Removed") },
  })

  return (
    <div className="space-y-4 h-[calc(100vh-8rem)] flex flex-col">
      <div className="flex items-center justify-between shrink-0">
        <div><h1 className="text-2xl font-bold">Applications</h1><p className="text-sm text-muted-foreground">{apps.length} total tracked</p></div>
        <Link href="/dashboard/jobs" className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90"><Plus className="w-4 h-4" />Add</Link>
      </div>
      {isLoading ? <div className="shimmer flex-1 rounded-2xl" /> : (
        <div className="flex gap-4 overflow-x-auto pb-4 flex-1 min-h-0">
          {COLUMNS.map(status => {
            const cfg = APPLICATION_STATUS_CONFIG[status]
            const colApps = apps.filter(a => a.status === status)
            return (
              <div key={status} className="shrink-0 w-60 flex flex-col">
                <div className="flex items-center gap-2 mb-3">
                  <span>{cfg.icon}</span>
                  <span className="text-sm font-semibold">{cfg.label}</span>
                  <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium ml-auto", cfg.bgColor, cfg.color)}>{colApps.length}</span>
                </div>
                <div className="flex-1 space-y-2 overflow-y-auto">
                  {colApps.length === 0 && <div className="border-2 border-dashed border-border rounded-2xl p-4 text-center text-xs text-muted-foreground">Empty</div>}
                  {colApps.map(app => (
                    <div key={app.id} className="bg-card border border-border rounded-2xl p-3 hover:shadow-md transition-all group relative">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold truncate">{app.job?.title || "Unknown Role"}</p>
                          <p className="text-xs text-muted-foreground truncate">{app.job?.company}</p>
                          {app.applied_at && <p className="text-xs text-muted-foreground mt-1">{timeAgo(app.applied_at)}</p>}
                        </div>
                        <div className="relative">
                          <button onClick={() => setOpenMenu(openMenu === app.id ? null : app.id)} className="p-1 rounded opacity-0 group-hover:opacity-100 text-muted-foreground">
                            <MoreHorizontal className="w-3.5 h-3.5" />
                          </button>
                          {openMenu === app.id && (
                            <>
                              <div className="fixed inset-0 z-10" onClick={() => setOpenMenu(null)} />
                              <div className="absolute right-0 top-6 z-20 w-44 bg-card border border-border rounded-xl shadow-xl overflow-hidden">
                                <p className="px-3 py-1.5 text-xs font-semibold text-muted-foreground border-b border-border">Move to</p>
                                {COLUMNS.map(s => (
                                  <button key={s} onClick={() => { updateMutation.mutate({ id: app.id, status: s }); setOpenMenu(null) }} className={cn("w-full flex items-center gap-2 px-3 py-1.5 text-xs hover:bg-muted", app.status === s && "bg-muted/50 font-medium")}>
                                    {APPLICATION_STATUS_CONFIG[s].icon} {APPLICATION_STATUS_CONFIG[s].label}
                                  </button>
                                ))}
                                <div className="border-t border-border">
                                  <button onClick={() => { deleteMutation.mutate(app.id); setOpenMenu(null) }} className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10">
                                    <Trash2 className="w-3 h-3" />Delete
                                  </button>
                                </div>
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
