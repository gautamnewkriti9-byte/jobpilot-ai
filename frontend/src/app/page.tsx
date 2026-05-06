import Link from "next/link"

export default function HomePage() {
  return (
    <main className="min-h-screen bg-[#060814] text-white flex flex-col">
      <nav className="flex items-center justify-between px-8 py-6 max-w-7xl mx-auto w-full">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center font-bold text-sm">JP</div>
          <span className="text-lg font-semibold">JobPilot AI</span>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/auth/login" className="text-sm text-white/70 hover:text-white transition-colors px-4 py-2">Sign in</Link>
          <Link href="/auth/register" className="text-sm bg-indigo-600 hover:bg-indigo-500 transition-colors px-4 py-2 rounded-lg font-medium">Get started free</Link>
        </div>
      </nav>
      <section className="flex-1 flex flex-col items-center justify-center text-center px-4 py-20">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs font-medium mb-8">
          <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse" />
          AI-powered job automation
        </div>
        <h1 className="text-5xl md:text-7xl font-bold tracking-tight leading-tight mb-6">
          Land your dream job<br />
          <span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">on autopilot</span>
        </h1>
        <p className="text-lg text-white/50 max-w-2xl mb-10 leading-relaxed">
          JobPilot AI aggregates jobs from LinkedIn, Indeed, Naukri & Foundit, matches them to your profile, tailors your resume, writes cover letters, and auto-fills applications.
        </p>
        <div className="flex gap-3">
          <Link href="/auth/register" className="px-6 py-3.5 bg-indigo-600 hover:bg-indigo-500 rounded-xl font-semibold text-sm transition-all hover:-translate-y-0.5">Start automating for free →</Link>
          <Link href="/auth/login" className="px-6 py-3.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl font-medium text-sm transition-all">Sign in</Link>
        </div>
        <div className="grid grid-cols-3 gap-8 mt-20 text-white/40 text-sm">
          {[["10x", "Faster applications"], ["4", "Job boards"], ["AI", "Powered matching"]].map(([v, l]) => (
            <div key={l} className="flex flex-col items-center"><span className="text-2xl font-bold text-white/80 mb-1">{v}</span><span>{l}</span></div>
          ))}
        </div>
      </section>
    </main>
  )
}
