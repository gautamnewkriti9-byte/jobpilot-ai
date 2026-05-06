"use client"
import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Target, Sparkles, Copy, Loader2, CheckCircle2, Trash2, Send } from "lucide-react"
import { outreachApi } from "@/lib/api"
import { cn, formatDate } from "@/lib/utils"
import toast from "react-hot-toast"

export default function OutreachPage() {
  const qc = useQueryClient()
  const [selected, setSelected] = useState<string | null>(null)
  const [platform, setPlatform] = useState("LinkedIn")
  const [tone, setTone] = useState("professional")
  const [form, setForm] = useState({ recipient_name: "", recipient_title: "", company: "", job_title: "" })

  const { data } = useQuery({ queryKey: ["outreach"], queryFn: () => outreachApi.list().then(r => r.data.data.data) })
  const messages = data || []
  const selectedMsg = messages.find((m: { id: string }) => m.id === selected)

  const generateMutation = useMutation({
    mutationFn: () => outreachApi.generate({ ...form, platform, tone }),
    onSuccess: res => { toast.success("Generated!"); qc.invalidateQueries({ queryKey: ["outreach"] }); setSelected(res.data.data.id) },
    onError: () => toast.error("Generation failed"),
  })

  const sentMutation = useMutation({
    mutationFn: (id: string) => outreachApi.markSent(id),
    onSuccess: () => { toast.success("Marked as sent!"); qc.invalidateQueries({ queryKey: ["outreach"] }) },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => outreachApi.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["outreach"] }); setSelected(null) },
  })

  return (
    <div className="max-w-7xl">
      <div className="mb-6"><h1 className="text-2xl font-bold">Recruiter Outreach</h1><p className="text-muted-foreground text-sm mt-1">Generate personalized LinkedIn DMs and cold emails.</p></div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="space-y-4">
          <div className="bg-card rounded-2xl border border-border p-5">
            <h3 className="font-semibold mb-4 flex items-center gap-2 text-sm"><Sparkles className="w-4 h-4 text-primary" />Generate Message</h3>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                {["LinkedIn", "Email"].map(p => <button key={p} onClick={() => setPlatform(p)} className={cn("py-2 rounded-xl border text-sm font-medium transition-all", platform === p ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground")}>{p}</button>)}
              </div>
              <div className="flex gap-2">
                {["professional", "friendly", "bold"].map(t => <button key={t} onClick={() => setTone(t)} className={cn("flex-1 py-1.5 rounded-lg border text-xs font-medium capitalize transition-all", tone === t ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground")}>{t}</button>)}
              </div>
              {[{ k: "recipient_name", l: "Recipient Name", p: "Sarah Johnson" }, { k: "recipient_title", l: "Their Title", p: "Engineering Manager" }, { k: "company", l: "Company", p: "Razorpay" }, { k: "job_title", l: "Target Role", p: "Senior Frontend Engineer" }].map(f => (
                <div key={f.k}>
                  <label className="text-xs font-medium text-muted-foreground block mb-1">{f.l}</label>
                  <input value={form[f.k as keyof typeof form]} onChange={e => setForm(p => ({ ...p, [f.k]: e.target.value }))} placeholder={f.p} className="w-full px-3 py-2 rounded-xl bg-muted border border-border focus:border-primary focus:outline-none text-sm placeholder:text-muted-foreground/40" />
                </div>
              ))}
              <button onClick={() => generateMutation.mutate()} disabled={generateMutation.isPending || !form.recipient_name || !form.company} className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold disabled:opacity-60">
                {generateMutation.isPending ? <><Loader2 className="w-4 h-4 animate-spin" />Generating...</> : <><Sparkles className="w-4 h-4" />Generate</>}
              </button>
            </div>
          </div>
          <div className="bg-card rounded-2xl border border-border p-5">
            <h3 className="font-semibold mb-3 text-sm flex items-center gap-2"><Target className="w-4 h-4 text-muted-foreground" />Saved<span className="ml-auto text-xs text-muted-foreground">{messages.length}</span></h3>
            <div className="space-y-2">
              {messages.map((m: { id: string; recipient_name: string; company: string; platform: string; is_sent: boolean; created_at: string }) => (
                <div key={m.id} onClick={() => setSelected(m.id)} className={cn("p-3 rounded-xl border cursor-pointer transition-all group", selected === m.id ? "border-primary bg-primary/5" : "border-border hover:border-primary/30")}>
                  <div className="flex items-start justify-between">
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold truncate">{m.recipient_name} @ {m.company}</p>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="text-xs text-muted-foreground">{m.platform}</span>
                        {m.is_sent && <span className="text-xs text-emerald-500 flex items-center gap-0.5"><CheckCircle2 className="w-2.5 h-2.5" />Sent</span>}
                      </div>
                    </div>
                    <button onClick={e => { e.stopPropagation(); deleteMutation.mutate(m.id) }} className="opacity-0 group-hover:opacity-100 p-1 text-muted-foreground hover:text-red-500"><Trash2 className="w-3 h-3" /></button>
                  </div>
                </div>
              ))}
              {messages.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No messages yet</p>}
            </div>
          </div>
        </div>
        <div className="lg:col-span-2">
          {selectedMsg ? (
            <div className="bg-card rounded-2xl border border-border overflow-hidden h-full flex flex-col">
              <div className="px-5 py-4 border-b border-border flex items-center justify-between">
                <div><p className="font-semibold text-sm">To: {selectedMsg.recipient_name}</p><p className="text-xs text-muted-foreground">{selectedMsg.platform} · {formatDate(selectedMsg.created_at)}</p></div>
                <div className="flex gap-2">
                  {!selectedMsg.is_sent && <button onClick={() => sentMutation.mutate(selectedMsg.id)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-medium"><Send className="w-3.5 h-3.5" />Mark Sent</button>}
                  <button onClick={() => { navigator.clipboard.writeText(selectedMsg.content); toast.success("Copied!") }} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border text-xs font-medium"><Copy className="w-3.5 h-3.5" />Copy</button>
                </div>
              </div>
              <div className="flex-1 p-6 overflow-auto">
                {selectedMsg.subject && <p className="text-xs font-semibold text-muted-foreground mb-2">Subject: {selectedMsg.subject}</p>}
                <div className="text-sm leading-relaxed whitespace-pre-wrap bg-muted/30 rounded-xl p-4 border border-border">{selectedMsg.content}</div>
              </div>
            </div>
          ) : (
            <div className="h-full min-h-64 flex flex-col items-center justify-center rounded-2xl border border-dashed border-border text-center p-8">
              <Target className="w-12 h-12 text-muted-foreground/30 mb-3" />
              <p className="font-medium text-muted-foreground">Generate or select a message</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
