"use client"

import { useState } from "react"
import { signIn } from "next-auth/react"
import { useSearchParams } from "next/navigation"
import Image from "next/image"
import { Eye, EyeOff } from "lucide-react"

export default function LoginForm() {
  const searchParams = useSearchParams()
  const callbackError = searchParams.get("error")

  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState(callbackError ? "Invalid email or password." : "")

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError("")

    const result = await signIn("credentials", {
      email,
      password,
      redirect: false,
    })

    if (result?.error) {
      setError("Invalid email or password.")
      setLoading(false)
    } else {
      window.location.href = "/dashboard"
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#1B2D5B] relative overflow-hidden">
      {/* Background icon pattern */}
      <div
        className="absolute inset-0 opacity-[0.12]"
        style={{
          backgroundImage: "url('/images/expoplanner-icon-bg.png')",
          backgroundSize: "380px auto",
          backgroundRepeat: "repeat",
        }}
      />

      <div className="relative z-10 bg-white rounded-2xl shadow-2xl w-full max-w-md p-10">
        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <Image
            src="/images/expoplannerblue.png"
            alt="Expo Planner"
            width={210}
            height={210}
            className="object-contain mb-3"
            priority
          />
          <div className="flex items-center gap-2.5 mt-1">
            <span className="h-px w-7 bg-[#2E7AF0] block" />
            <p className="text-[#1B2D5B] text-[10px] font-bold tracking-[0.22em] uppercase">
              Exhibition Planning Platform
            </p>
            <span className="h-px w-7 bg-[#2E7AF0] block" />
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="email" className="block text-sm font-semibold text-gray-700 mb-1.5">
              Email address
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#2E7AF0] focus:border-transparent text-sm transition"
              placeholder="you@company.com"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-semibold text-gray-700 mb-1.5">
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 pr-11 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#2E7AF0] focus:border-transparent text-sm transition"
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition"
                tabIndex={-1}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-600 text-sm px-4 py-3 rounded-lg">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 bg-[#1B2D5B] hover:bg-[#243770] text-white font-semibold rounded-lg transition disabled:opacity-60 disabled:cursor-not-allowed text-sm"
          >
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </form>

        <p className="text-center text-xs text-gray-400 mt-8">
          Access is managed by your administrator.
        </p>
      </div>
    </div>
  )
}
