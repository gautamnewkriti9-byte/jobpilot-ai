"use client"
import { Search, Bell, Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"
import { useUIStore, useAuthStore } from "@/store"
import Link from "next/link"

export function TopBar() {
  const { user } = useAuthStore()
  const { setTheme } = useTheme()
  const { theme, setTheme: setStoreTheme, toggleSidebar } = useUIStore()

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark"
    setStoreTheme(next)
    setTheme(next)
  }

  return (
    <header className="h-16 border-b border-border bg-background/80 backdrop-blur-sm sticky top-0 z-10 flex items-center gap-4 px-6">
      <div className="flex-1 max-w-md relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input type="text" placeholder="Search jobs, companies..." className="w-full pl-9 pr-4 py-2 rounded-lg bg-muted/50 border border-border focus:border-primary focus:outline-none text-sm placeholder:text-muted-foreground/60" />
      </div>
      <div className="flex items-center gap-2 ml-auto">
        <Link href="/dashboard/jobs" className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 transition-colors">Find Jobs</Link>
        <button onClick={toggleTheme} className="w-9 h-9 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-all">
          {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
        <button className="w-9 h-9 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-all relative">
          <Bell className="w-4 h-4" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full" />
        </button>
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-xs font-bold text-white cursor-pointer">
          {user?.name?.[0]?.toUpperCase() || "U"}
        </div>
      </div>
    </header>
  )
}
