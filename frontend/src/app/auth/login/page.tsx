"use client"
import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import toast from "react-hot-toast"
import { Eye, EyeOff, Loader2 } from "lucide-react"
import { authApi } from "@/lib/api"
import { useAuthStore } from "@/store"

const schema = z.object({ email: z.string().email("Invalid email"), password: z.string().min(6, "Min 6 characters") })
type FormData = z.infer<typeof schema>

export default function LoginPage() {
  const router = useRouter()
  const { setUser, setToken } = useAuthStore()
  const [showPassword, setShowPassword] = useState(false)
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({ resolver: zodResolver(schema) })

  async function onSubmit(data: FormData) {
    try {
      const res = await authApi.login(data.email, data.password)
      const { access_token, user } = res.data.data
      setToken(access_token)
      setUser(user)
      toast.success("Welcome back!")
      router.push("/dashboard")
    } catch {
      toast.error("Invalid email or password")
    }
  }

  return (
    <div className="min-h-screen bg-[#060814] text-white flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <Link href="/" className="flex items-center gap-2 mb-8">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center font-bold text-sm">JP</div>
          <span className="font-semibold">JobPilot AI</span>
        </Link>
        <h1 className="text-2xl font-bold mb-1">Welcome back</h1>
        <p className="text-white/40 text-sm mb-8">Sign in to your account</p>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-white/70 mb-1.5">Email</label>
            <input {...register("email")} type="email" placeholder="you@example.com" className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:border-indigo-500 focus:outline-none text-sm placeholder:text-white/20" />
            {errors.email && <p className="text-red-400 text-xs mt-1">{errors.email.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-white/70 mb-1.5">Password</label>
            <div className="relative">
              <input {...register("password")} type={showPassword ? "text" : "password"} placeholder="••••••••" className="w-full px-4 py-3 pr-10 rounded-xl bg-white/5 border border-white/10 focus:border-indigo-500 focus:outline-none text-sm placeholder:text-white/20" />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60">
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {errors.password && <p className="text-red-400 text-xs mt-1">{errors.password.message}</p>}
          </div>
          <button type="submit" disabled={isSubmitting} className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 rounded-xl font-semibold text-sm transition-all flex items-center justify-center gap-2">
            {isSubmitting ? <><Loader2 className="w-4 h-4 animate-spin" />Signing in...</> : "Sign in"}
          </button>
        </form>
        <p className="text-center text-sm text-white/40 mt-6">
          No account? <Link href="/auth/register" className="text-indigo-400 hover:text-indigo-300 font-medium">Sign up free</Link>
        </p>
      </div>
    </div>
  )
}
