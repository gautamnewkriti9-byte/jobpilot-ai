"use client"
import { useQuery } from "@tanstack/react-query"
import { useAuthStore } from "@/store"
import { analyticsApi, jobsApi } from "@/lib/api"
import { Briefcase, Send, TrendingUp, Target, Zap, Sparkles } from "lucide-react"
import Link from "next/link"
import { cn, formatNumber } from "@/lib/utils"

function StatCard({ title, value, icon: Icon, color }: { title: string; value: string; icon: React.ElementType; color: string }) {
  return (
    <div className="bg-card rounded-2xl border border-border p-5 hover:shadow-md transition-all">
      <div className="flex items-center justify-between mb-3">
        <p className="text-sm text-muted-foreground">{title}</p>
        <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center", color)}><Icon className="w-4 h-4" /></div>
      </div>
      <p className="text-2xl font-bold">{value}</p>
    </div>
  )
}

export default function DashboardPage() {
  const { user } = useAuthStore()
  const { data: stats } = useQuery({ queryKey: ["dashboard-stats"], queryFn: () => analyticsApi.dashboard().then(r => r.data.data), staleTime: 5 * 60 * 1000 })

  const firstName = user?.name?.split(" ")[0] || "there"
  const hour = new Date().getHours()
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening"

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold">{greeting}, {firstName} 👋</h1>
          <p className="text-muted-foreground text-sm mt-1">Here is what is happening with your job search today.</p>
        </div>
        <Link href="/dashboard/jobs" className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-xl text-sm font-medium hover:bg-primary/90 transition-all">
          <Zap className="w-4 h-4" />Find Jobs
        </Link>
      </div>

      <div className="flex items-center gap-3 p-4 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/20">
        <Sparkles className="w-5 h-5 text-indigo-500 shrink-0" />
        <p className="text-sm text-indigo-700 dark:text-indigo-300">Upload your resume and click <strong>Find Jobs</strong> to get started with AI-powered job matching.</p>
      </div>

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard title="Total Applications" value={formatNumber(stats?.total_applications || 0)} icon={Send} color="bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400" />
        <StatCard title="This Week" value={formatNumber(stats?.applications_this_week || 0)} icon={Briefcase} color="bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400" />
        <StatCard title="Response Rate" value={`${stats?.response_rate || 0}%`} icon={TrendingUp} color="bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" />
        <StatCard title="Avg Match Score" value={`${stats?.avg_match_score || 0}%`} icon={Target} color="bg-purple-50 dark:bg-purple-500/10 text-purple-600 dark:text-purple-400" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { href: "/dashboard/jobs", emoji: "🔍", title: "Browse Jobs", desc: "Find jobs from 4 platforms with AI matching" },
          { href: "/dashboard/resume", emoji: "📄", title: "Upload Resume", desc: "Parse and analyze your resume with AI" },
          { href: "/dashboard/cover-letter", emoji: "✍️", title: "Cover Letter", desc: "Generate personalized cover letters instantly" },
          { href: "/dashboard/outreach", emoji: "📨", title: "Recruiter Outreach", desc: "Write personalized LinkedIn & email messages" },
          { href: "/dashboard/autofill", emoji: "🤖", title: "Auto-Fill Apps", desc: "Playwright automation for job applications" },
          { href: "/dashboard/analytics", emoji: "📊", title: "Analytics", desc: "Track your job search performance" },
        ].map(item => (
          <Link key={item.href} href={item.href} className="flex items-start gap-3 p-4 rounded-2xl bg-card border border-border hover:border-primary/30 hover:shadow-md transition-all group">
            <span className="text-2xl">{item.emoji}</span>
            <div><p className="font-semibold text-sm group-hover:text-primary transition-colors">{item.title}</p><p className="text-xs text-muted-foreground mt-0.5">{item.desc}</p></div>
          </Link>
        ))}
      </div>
    </div>
  )
}
