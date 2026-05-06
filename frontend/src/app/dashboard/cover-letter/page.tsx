"use client"
import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Sparkles, Copy, Trash2, Heart, Loader2, MessageSquare } from "lucide-react"
import { coverLetterApi } from "@/lib/api"
import { cn, formatDate } from "@/lib/utils"
import toast from "react-hot-toast"

export default function CoverLetterPage() {
  const qc = useQueryClient()
  const [selected, setSelected] = useState<string | null>(null)
  const [tone, setTone] = useState("professional")
  const [jobDesc, setJobDesc] = useState("")
  const [instructions, setInstructions] = useState("")

  const { data } = useQuery({ queryKey: ["cover-letters"], queryFn: () => coverLetterApi.list().then(r => r.data.data.data) })
  const letters = data || []
  const selectedLetter = letters.find((l: { id: string }) => l.id === selected)

  const generateMutation = useMutation({
    mutationFn: () => coverLetterApi.generate({ tone, job_description: jobDesc, custom_instructions: instructions }),
    onSuccess: res => { toast.success("Generated!"); qc.invalidateQueries({ queryKey: ["cover-letters"] }); setSelected(res.data.data.id) },
    onError: () => toast.error("Generation failed"),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => coverLetterApi.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["cover-letters"] }); setSelected(null) },
  })

  const favMutation = useMutation({
    mutationFn: (id: string) => coverLetterApi.toggleFavorite(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["cover-letters"] }),
  })

  return (
    <div className="max-w-7xl">
      <div className="mb-6"><h1 className="text-2xl font-bold">Cover Letter Generator</h1><p className="text-muted-foreground text-sm mt-1">Generate AI-written cover letters in seconds.</p></div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="space-y-4">
          <div className="bg-card rounded-2xl border border-border p-5">
            <h3 className="font-semibold mb-4 flex items-center gap-2"><Sparkles className="w-4 h-4 text-primary" />Generate New</h3>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-muted-foreground block mb-2">Tone</label>
                <div className="space-y-2">
                  {[{ v: "professional", l: "🎩 Professional" }, { v: "enthusiastic", l: "🔥 Enthusiastic" }, { v: "casual", l: "😊 Casual" }].map(t => (
                    <button key={t.v} onClick={() => setTone(t.v)} className={cn("w-full flex items-center gap-2 px-3 py-2.5 rounded-xl border text-sm transition-all text-left", tone === t.v ? "border-primary bg-primary/5 text-primary" : "border-border text-muted-foreground hover:border-primary/30")}>
                      {t.l}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground block mb-2">Job Description (optional)</label>
                <textarea value={jobDesc} onChange={e => setJobDesc(e.target.value)} placeholder="Paste the job description here..." rows={3} className="w-full px-3 py-2.5 rounded-xl bg-muted border border-border focus:border-primary focus:outline-none text-sm resize-none placeholder:text-muted-foreground/50" />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground block mb-2">Custom Instructions</label>
                <textarea value={instructions} onChange={e => setInstructions(e.target.value)} placeholder="e.g. Emphasize my React experience..." rows={2} className="w-full px-3 py-2.5 rounded-xl bg-muted border border-border focus:border-primary focus:outline-none text-sm resize-none placeholder:text-muted-foreground/50" />
              </div>
              <button onClick={() => generateMutation.mutate()} disabled={generateMutation.isPending} className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-all disabled:opacity-60">
                {generateMutation.isPending ? <><Loader2 className="w-4 h-4 animate-spin" />Generating...</> : <><Sparkles className="w-4 h-4" />Generate</>}
              </button>
            </div>
          </div>
          <div className="bg-card rounded-2xl border border-border p-5">
            <h3 className="font-semibold mb-4 text-sm flex items-center gap-2"><MessageSquare className="w-4 h-4 text-muted-foreground" />Saved Letters<span className="ml-auto text-xs text-muted-foreground">{letters.length}</span></h3>
            <div className="space-y-2">
              {letters.map((l: { id: string; title: string; tone: string; is_favorite: boolean; created_at: string }) => (
                <div key={l.id} onClick={() => setSelected(l.id)} className={cn("p-3 rounded-xl border cursor-pointer transition-all group", selected === l.id ? "border-primary bg-primary/5" : "border-border hover:border-primary/30")}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1"><p className="text-xs font-semibold truncate">{l.title}</p><p className="text-xs text-muted-foreground">{l.tone} · {formatDate(l.created_at)}</p></div>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100">
                      <button onClick={e => { e.stopPropagation(); favMutation.mutate(l.id) }} className={cn("p-1 rounded", l.is_favorite ? "text-red-500" : "text-muted-foreground")}><Heart className={cn("w-3 h-3", l.is_favorite && "fill-current")} /></button>
                      <button onClick={e => { e.stopPropagation(); deleteMutation.mutate(l.id) }} className="p-1 rounded text-muted-foreground hover:text-red-500"><Trash2 className="w-3 h-3" /></button>
                    </div>
                  </div>
                </div>
              ))}
              {letters.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No letters yet</p>}
            </div>
          </div>
        </div>
        <div className="lg:col-span-2">
          {selectedLetter ? (
            <div className="bg-card rounded-2xl border border-border overflow-hidden h-full flex flex-col">
              <div className="px-5 py-4 border-b border-border flex items-center justify-between">
                <p className="font-semibold text-sm">{selectedLetter.title}</p>
                <button onClick={() => { navigator.clipboard.writeText(selectedLetter.content); toast.success("Copied!") }} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border text-xs font-medium hover:border-primary/50 transition-all"><Copy className="w-3.5 h-3.5" />Copy</button>
              </div>
              <div className="flex-1 p-6 overflow-auto"><div className="text-sm leading-relaxed whitespace-pre-wrap">{selectedLetter.content}</div></div>
            </div>
          ) : (
            <div className="h-full min-h-64 flex flex-col items-center justify-center rounded-2xl border border-dashed border-border text-center p-8">
              <MessageSquare className="w-12 h-12 text-muted-foreground/30 mb-3" />
              <p className="font-medium text-muted-foreground">Generate or select a cover letter</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
