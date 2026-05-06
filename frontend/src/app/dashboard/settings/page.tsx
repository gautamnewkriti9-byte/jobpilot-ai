"use client"
import { useState } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { Settings, User, Bell, Zap, Briefcase, Plus, X, Save } from "lucide-react"
import { preferencesApi } from "@/lib/api"
import { cn } from "@/lib/utils"
import toast from "react-hot-toast"
import { useAuthStore } from "@/store"

const TABS = [{ id: "profile", label: "Profile", icon: User }, { id: "preferences", label: "Job Preferences", icon: Briefcase }, { id: "notifications", label: "Notifications", icon: Bell }]

export default function SettingsPage() {
  const { user } = useAuthStore()
  const qc = useQueryClient()
  const [activeTab, setActiveTab] = useState("preferences")
  const [newSkill, setNewSkill] = useState("")
  const [newLocation, setNewLocation] = useState("")
  const [newTitle, setNewTitle] = useState("")

  const { data: prefs } = useQuery({ queryKey: ["preferences"], queryFn: () => preferencesApi.get().then(r => r.data.data) })

  const updateMutation = useMutation({
    mutationFn: (data: Record<string, unknown>) => preferencesApi.update(data),
    onSuccess: () => { toast.success("Saved!"); qc.invalidateQueries({ queryKey: ["preferences"] }) },
  })

  function addToArray(field: string, value: string, setter: (v: string) => void) {
    if (!value.trim() || !prefs) return
    const curr = (prefs[field] as string[]) || []
    if (curr.includes(value.trim())) return
    updateMutation.mutate({ [field]: [...curr, value.trim()] })
    setter("")
  }

  function removeFromArray(field: string, value: string) {
    if (!prefs) return
    updateMutation.mutate({ [field]: ((prefs[field] as string[]) || []).filter((v: string) => v !== value) })
  }

  return (
    <div className="max-w-5xl">
      <div className="mb-6"><h1 className="text-2xl font-bold flex items-center gap-2"><Settings className="w-6 h-6 text-primary" />Settings</h1></div>
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="space-y-1">
          {TABS.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={cn("w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all text-left", activeTab === tab.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground hover:bg-muted")}>
              <tab.icon className="w-4 h-4" />{tab.label}
            </button>
          ))}
        </div>
        <div className="lg:col-span-3 space-y-5">
          {activeTab === "profile" && (
            <div className="bg-card rounded-2xl border border-border p-6 space-y-4">
              <h2 className="font-semibold">Profile</h2>
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-xl font-bold text-white">{user?.name?.[0]?.toUpperCase() || "U"}</div>
                <div><p className="font-semibold">{user?.name}</p><p className="text-sm text-muted-foreground">{user?.email}</p></div>
              </div>
            </div>
          )}
          {activeTab === "preferences" && prefs && (
            <>
              {[{ field: "job_titles", label: "Target Job Titles", placeholder: "e.g. Senior React Developer", val: newTitle, setter: setNewTitle, color: "bg-primary/10 text-primary" }, { field: "locations", label: "Preferred Locations", placeholder: "e.g. Bangalore, Remote", val: newLocation, setter: setNewLocation, color: "bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-400" }, { field: "skills", label: "Your Skills", placeholder: "e.g. React, TypeScript", val: newSkill, setter: setNewSkill, color: "bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" }].map(item => (
                <div key={item.field} className="bg-card rounded-2xl border border-border p-5">
                  <h3 className="font-semibold mb-3 text-sm">{item.label}</h3>
                  <div className="flex flex-wrap gap-2 mb-3">
                    {((prefs[item.field] as string[]) || []).map((v: string) => (
                      <span key={v} className={cn("flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium", item.color)}>
                        {v}<button onClick={() => removeFromArray(item.field, v)} className="hover:text-red-500"><X className="w-3 h-3" /></button>
                      </span>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input value={item.val} onChange={e => item.setter(e.target.value)} onKeyDown={e => e.key === "Enter" && addToArray(item.field, item.val, item.setter)} placeholder={item.placeholder} className="flex-1 px-3 py-2 rounded-xl bg-muted border border-border focus:border-primary focus:outline-none text-sm" />
                    <button onClick={() => addToArray(item.field, item.val, item.setter)} className="px-3 py-2 rounded-xl bg-primary text-primary-foreground text-sm hover:bg-primary/90"><Plus className="w-4 h-4" /></button>
                  </div>
                </div>
              ))}
              <div className="bg-card rounded-2xl border border-border p-5">
                <h3 className="font-semibold mb-3 text-sm">Work Mode</h3>
                <div className="flex gap-2">
                  {[{ v: "REMOTE", l: "🌍 Remote" }, { v: "HYBRID", l: "🔄 Hybrid" }, { v: "ONSITE", l: "🏢 On-site" }].map(t => (
                    <button key={t.v} onClick={() => updateMutation.mutate({ remote_preference: t.v })} className={cn("flex-1 py-2 rounded-xl border text-sm font-medium transition-all", prefs.remote_preference === t.v ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground")}>{t.l}</button>
                  ))}
                </div>
              </div>
            </>
          )}
          {activeTab === "notifications" && prefs && (
            <div className="bg-card rounded-2xl border border-border p-6 space-y-4">
              <h2 className="font-semibold">Notifications</h2>
              <div className="flex items-center justify-between py-3 border-b border-border">
                <div><p className="text-sm font-medium">Email notifications</p><p className="text-xs text-muted-foreground">Get updates about new job matches</p></div>
                <div onClick={() => updateMutation.mutate({ email_notifications: !prefs.email_notifications })} className={cn("w-11 h-6 rounded-full relative cursor-pointer transition-colors", prefs.email_notifications ? "bg-primary" : "bg-muted")}>
                  <div className={cn("absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform", prefs.email_notifications ? "translate-x-5" : "translate-x-0.5")} />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
