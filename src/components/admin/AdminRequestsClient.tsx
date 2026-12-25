"use client"

import { useState } from "react"
import { CheckCircle2, XCircle, Clock, UserCircle2 } from "lucide-react"

interface Request {
  id: string
  status: string
  requestedAt: string | Date
  reviewedAt: string | Date | null
  user: { id: string; name: string | null; email: string }
}

export default function AdminRequestsClient({ initialRequests }: { initialRequests: Request[] }) {
  const [requests, setRequests] = useState<Request[]>(initialRequests)
  const [loading, setLoading] = useState<string | null>(null)

  async function handleAction(id: string, action: "approve" | "deny") {
    setLoading(id + action)
    const res = await fetch(`/api/access-requests/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    })
    if (res.ok) {
      const updated = await res.json()
      setRequests((prev) => prev.map((r) => (r.id === id ? { ...r, status: updated.status } : r)))
    }
    setLoading(null)
  }

  const pending = requests.filter((r) => r.status === "PENDING")
  const reviewed = requests.filter((r) => r.status !== "PENDING")

  if (requests.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
        <CheckCircle2 size={40} className="mx-auto text-gray-300 mb-3" />
        <p className="text-gray-500 font-medium">No access requests yet.</p>
        <p className="text-gray-400 text-sm mt-1">Requests from users will appear here.</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Pending */}
      {pending.length > 0 && (
        <section>
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
            Pending — {pending.length}
          </h2>
          <div className="space-y-3">
            {pending.map((req) => (
              <RequestCard
                key={req.id}
                req={req}
                loading={loading}
                onAction={handleAction}
              />
            ))}
          </div>
        </section>
      )}

      {/* Reviewed */}
      {reviewed.length > 0 && (
        <section>
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
            Reviewed
          </h2>
          <div className="space-y-3">
            {reviewed.map((req) => (
              <RequestCard
                key={req.id}
                req={req}
                loading={loading}
                onAction={handleAction}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

function RequestCard({
  req, loading, onAction,
}: {
  req: Request
  loading: string | null
  onAction: (id: string, action: "approve" | "deny") => void
}) {
  const statusConfig = {
    PENDING: { color: "text-amber-600 bg-amber-50", icon: <Clock size={13} />, label: "Pending" },
    APPROVED: { color: "text-green-700 bg-green-50", icon: <CheckCircle2 size={13} />, label: "Approved" },
    DENIED: { color: "text-red-600 bg-red-50", icon: <XCircle size={13} />, label: "Denied" },
  } as Record<string, { color: string; icon: React.ReactNode; label: string }>

  const cfg = statusConfig[req.status] ?? statusConfig.PENDING
  const requestedAt = new Date(req.requestedAt).toLocaleDateString("en-GB", {
    day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  })

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm px-5 py-4 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-9 h-9 rounded-full bg-[#1B2D5B]/10 flex items-center justify-center flex-shrink-0">
          <UserCircle2 size={18} className="text-[#1B2D5B]" />
        </div>
        <div className="min-w-0">
          <p className="font-semibold text-[#1B2D5B] text-sm truncate">
            {req.user.name ?? req.user.email}
          </p>
          <p className="text-gray-400 text-xs truncate">{req.user.email}</p>
          <p className="text-gray-400 text-xs mt-0.5">Requested {requestedAt}</p>
        </div>
      </div>

      <div className="flex items-center gap-3 flex-shrink-0">
        <span className={`flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${cfg.color}`}>
          {cfg.icon} {cfg.label}
        </span>

        {req.status === "PENDING" && (
          <div className="flex gap-2">
            <button
              onClick={() => onAction(req.id, "approve")}
              disabled={!!loading}
              className="flex items-center gap-1.5 text-xs font-semibold text-white bg-[#34C759] hover:bg-green-600 px-3 py-1.5 rounded-lg transition disabled:opacity-50"
            >
              <CheckCircle2 size={12} />
              {loading === req.id + "approve" ? "…" : "Approve"}
            </button>
            <button
              onClick={() => onAction(req.id, "deny")}
              disabled={!!loading}
              className="flex items-center gap-1.5 text-xs font-semibold text-white bg-red-500 hover:bg-red-600 px-3 py-1.5 rounded-lg transition disabled:opacity-50"
            >
              <XCircle size={12} />
              {loading === req.id + "deny" ? "…" : "Deny"}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
