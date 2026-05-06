"use client"
import { useQuery } from "@tanstack/react-query"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts"
import { analyticsApi } from "@/lib/api"
import { TrendingUp, Target, Send, Award } from "lucide-react"

const COLORS = ["#6366f1", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899", "#06b6d4"]

export default function AnalyticsPage() {
  const { data } = useQuery({ queryKey: ["analytics"], queryFn: () => analyticsApi.dashboard().then(r => r.data.data) })

  const kpis = [
    { label: "Total Applications", value: data?.total_applications || 0, icon: Send, color: "text-indigo-500 bg-indigo-50 dark:bg-indigo-500/10" },
    { label: "Response Rate", value: `${data?.response_rate || 0}%`, icon: TrendingUp, color: "text-emerald-500 bg-emerald-50 dark:bg-emerald-500/10" },
    { label: "Interview Rate", value: `${data?.interview_rate || 0}%`, icon: Target, color: "text-purple-500 bg-purple-50 dark:bg-purple-500/10" },
    { label: "Avg Match Score", value: `${data?.avg_match_score || 0}%`, icon: Award, color: "text-amber-500 bg-amber-50 dark:bg-amber-500/10" },
  ]

  const statusData = data?.applications_by_status || []

  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-bold">Analytics</h1><p className="text-muted-foreground text-sm mt-1">Your job search performance overview.</p></div>
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map(k => (
          <div key={k.label} className="bg-card rounded-2xl border border-border p-5">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm text-muted-foreground">{k.label}</p>
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${k.color}`}><k.icon className="w-4 h-4" /></div>
            </div>
            <p className="text-3xl font-bold">{k.value}</p>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {statusData.length > 0 && (
          <div className="bg-card rounded-2xl border border-border p-5">
            <h3 className="font-semibold mb-5">Applications by Status</h3>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={statusData} margin={{ left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="status" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                  {statusData.map((_: unknown, i: number) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
        {statusData.length > 0 && (
          <div className="bg-card rounded-2xl border border-border p-5">
            <h3 className="font-semibold mb-5">Status Distribution</h3>
            <div className="flex gap-6 items-center">
              <ResponsiveContainer width={160} height={160}>
                <PieChart>
                  <Pie data={statusData} cx="50%" cy="50%" innerRadius={45} outerRadius={75} paddingAngle={3} dataKey="count">
                    {statusData.map((_: unknown, i: number) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2 flex-1">
                {statusData.map((item: { status: string; count: number }, i: number) => (
                  <div key={item.status} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2"><div className="w-2.5 h-2.5 rounded-full" style={{ background: COLORS[i % COLORS.length] }} /><span className="text-muted-foreground">{item.status}</span></div>
                    <span className="font-semibold">{item.count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
        {statusData.length === 0 && (
          <div className="xl:col-span-2 bg-card rounded-2xl border border-border p-12 text-center">
            <p className="text-4xl mb-3">📊</p>
            <p className="font-medium text-muted-foreground">No data yet</p>
            <p className="text-sm text-muted-foreground/60 mt-1">Apply to some jobs to see your analytics here</p>
          </div>
        )}
      </div>
    </div>
  )
}
