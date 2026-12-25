"use client"

import { useState } from "react"
import { Lock, ShieldCheck, Clock, XCircle, RefreshCw } from "lucide-react"

interface Props {
  accessRequestStatus: string | null // null = no request, "PENDING", "APPROVED", "DENIED"
}

export default function PasswordAccessBanner({ accessRequestStatus: initialStatus }: Props) {
  const [status, setStatus] = useState(initialStatus)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function requestAccess() {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch("/api/access-requests", { method: "POST" })
      if (res.status === 409) {
        setStatus("PENDING")
      } else if (res.ok) {
        setStatus("PENDING")
      } else {
        setError("Something went wrong. Please try again.")
      }
    } catch {
      setError("Network error. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  if (status === "APPROVED") return null

  const bannerConfig = {
    null: {
      bg: "bg-amber-50 border-amber-200",
      icon: <Lock size={16} className="text-amber-600 flex-shrink-0 mt-0.5" />,
      text: (
        <span className="text-amber-800 text-sm">
          <span className="font-semibold">Password column is hidden.</span>{" "}
          You need admin approval to view or edit passwords.
        </span>
      ),
      action: (
        <button
          onClick={requestAccess}
          disabled={loading}
          className="flex items-center gap-1.5 text-sm font-semibold text-white bg-[#1B2D5B] hover:bg-[#243770] px-4 py-1.5 rounded-lg transition disabled:opacity-60 whitespace-nowrap"
        >
          {loading ? <RefreshCw size={13} className="animate-spin" /> : <Lock size={13} />}
          {loading ? "Requesting…" : "Request Access"}
        </button>
      ),
    },
    PENDING: {
      bg: "bg-blue-50 border-blue-200",
      icon: <Clock size={16} className="text-blue-600 flex-shrink-0 mt-0.5" />,
      text: (
        <span className="text-blue-800 text-sm">
          <span className="font-semibold">Access request pending.</span>{" "}
          Your request has been sent to the admin. You will get access once it is approved.
        </span>
      ),
      action: null,
    },
    DENIED: {
      bg: "bg-red-50 border-red-200",
      icon: <XCircle size={16} className="text-red-600 flex-shrink-0 mt-0.5" />,
      text: (
        <span className="text-red-800 text-sm">
          <span className="font-semibold">Access request was denied.</span>{" "}
          Contact your administrator if you believe this is incorrect.
        </span>
      ),
      action: (
        <button
          onClick={requestAccess}
          disabled={loading}
          className="flex items-center gap-1.5 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 px-4 py-1.5 rounded-lg transition disabled:opacity-60 whitespace-nowrap"
        >
          <RefreshCw size={13} />
          Re-request Access
        </button>
      ),
    },
  } as Record<string | "null", { bg: string; icon: React.ReactNode; text: React.ReactNode; action: React.ReactNode }>

  const key = status ?? "null"
  const config = bannerConfig[key] ?? bannerConfig["null"]

  return (
    <div className={`flex items-center justify-between gap-4 px-4 py-2.5 border-b ${config.bg}`}>
      <div className="flex items-start gap-2">
        {config.icon}
        {config.text}
      </div>
      <div className="flex items-center gap-3">
        {error && <span className="text-xs text-red-600">{error}</span>}
        {config.action}
      </div>
      {status === "PENDING" && (
        <ShieldCheck size={18} className="text-blue-400 flex-shrink-0" />
      )}
    </div>
  )
}
