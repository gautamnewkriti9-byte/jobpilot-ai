"use client"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { LayoutDashboard, Briefcase, FileText, Send, BarChart3, Settings, LogOut, ChevronLeft, ChevronRight, MessageSquare, Target, Bot } from "lucide-react"
import { cn } from "@/lib/utils"
import { useUIStore, useAuthStore } from "@/store"

const navItems = [
  { href: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { href: "/dashboard/jobs", icon: Briefcase, label: "Jobs" },
  { href: "/dashboard/applications", icon: Send, label: "Applications" },
  { href: "/dashboard/resume", icon: FileText, label: "Resume" },
  { href: "/dashboard/cover-letter", icon: MessageSquare, label: "Cover Letters" },
  { href: "/dashboard/outreach", icon: Target, label: "Outreach" },
  { href: "/dashboard/autofill", icon: Bot, label: "Swipe & Apply" },
  { href: "/dashboard/analytics", icon: BarChart3, label: "Analytics" },
  { href: "/dashboard/settings", icon: Settings, label: "Settings" },
]

export function Sidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const { sidebarCollapsed, toggleSidebar } = useUIStore()
  const { logout, user } = useAuthStore()

  function handleLogout() {
    logout()
    router.push("/auth/login")
  }

  return (
    <aside className={cn("fixed left-0 top-0 h-full z-30 flex flex-col bg-[hsl(var(--sidebar-background))] border-r border-[hsl(var(--sidebar-border))] transition-all duration-300", sidebarCollapsed ? "w-16" : "w-64", "hidden lg:flex")}>
      <div className={cn("flex items-center h-16 px-4 border-b border-[hsl(var(--sidebar-border))] shrink-0", sidebarCollapsed ? "justify-center" : "gap-3")}>
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center font-bold text-sm text-white shrink-0">JP</div>
        {!sidebarCollapsed && <div><p className="text-sm font-semibold text-white">JobPilot AI</p><p className="text-xs text-white/40">Job Automation</p></div>}
      </div>
      <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href))
          return (
            <Link key={item.href} href={item.href} className={cn("flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all", isActive ? "bg-indigo-600 text-white font-medium" : "text-white/60 hover:text-white hover:bg-white/10", sidebarCollapsed && "justify-center px-2")}>
              <item.icon className="w-4 h-4 shrink-0" />
              {!sidebarCollapsed && <span>{item.label}</span>}
            </Link>
          )
        })}
      </nav>
      <div className="p-3 border-t border-[hsl(var(--sidebar-border))]">
        <button onClick={handleLogout} className={cn("w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-white/60 hover:text-red-400 hover:bg-red-400/10 transition-all", sidebarCollapsed && "justify-center px-2")}>
          <LogOut className="w-4 h-4" />
          {!sidebarCollapsed && <span>Sign out</span>}
        </button>
        {!sidebarCollapsed && user && (
          <div className="flex items-center gap-2 px-3 py-2 mt-2 rounded-lg bg-white/10">
            <div className="w-7 h-7 rounded-full bg-indigo-500 flex items-center justify-center text-xs font-bold text-white">{user.name?.[0]?.toUpperCase() || "U"}</div>
            <div className="flex-1 min-w-0"><p className="text-xs font-medium text-white truncate">{user.name}</p><p className="text-xs text-white/40 truncate">{user.email}</p></div>
          </div>
        )}
      </div>
      <button onClick={toggleSidebar} className="absolute -right-3 top-20 w-6 h-6 rounded-full bg-[hsl(var(--sidebar-border))] border border-[hsl(var(--sidebar-border))] flex items-center justify-center text-white/60 hover:text-white transition-colors">
        {sidebarCollapsed ? <ChevronRight className="w-3 h-3" /> : <ChevronLeft className="w-3 h-3" />}
      </button>
    </aside>
  )
}
