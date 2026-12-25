"use client"

import { useState, useEffect, useCallback } from "react"
import { Plus, X, MapPin, Calendar, Loader2, Trash2 } from "lucide-react"

interface Show {
  id: string
  name: string
  location: string
  date: string
  completionPercent: number
}

// ── constants ─────────────────────────────────────────────────────────────────

const ACCENT_COLORS = [
  { bar: "#2E7AF0", light: "#EEF4FF" },
  { bar: "#7C3AED", light: "#F3EEFF" },
  { bar: "#059669", light: "#ECFDF5" },
  { bar: "#D97706", light: "#FFFBEB" },
  { bar: "#DC2626", light: "#FEF2F2" },
  { bar: "#0891B2", light: "#ECFEFF" },
]

const SEGMENTS = 20

// ── helpers ───────────────────────────────────────────────────────────────────

function daysRemaining(dateStr: string): number {
  if (!dateStr) return NaN
  const show = new Date(dateStr)
  if (isNaN(show.getTime())) return NaN
  show.setHours(0, 0, 0, 0)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return Math.ceil((show.getTime() - today.getTime()) / 86400000)
}

function formatDate(dateStr: string): string {
  if (!dateStr) return "—"
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return "—"
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
}

function daysLabel(days: number): { text: string; color: string } {
  if (days > 14) return { text: `${days} days remaining`, color: "text-emerald-600" }
  if (days > 0)  return { text: `${days} day${days === 1 ? "" : "s"} remaining`, color: "text-amber-500" }
  if (days === 0) return { text: "Today! 🎉", color: "text-[#2E7AF0]" }
  return { text: "Show has passed", color: "text-gray-400" }
}

// ── SegmentedBar ──────────────────────────────────────────────────────────────

function SegmentedBar({ percent, color }: { percent: number; color: string }) {
  const filled = Math.round((percent / 100) * SEGMENTS)

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-[3px]">
        {Array.from({ length: SEGMENTS }).map((_, i) => (
          <div
            key={i}
            className="flex-1 h-2.5 rounded-[3px] transition-all duration-500"
            style={
              i < filled
                ? { background: `linear-gradient(90deg, ${color}dd, ${color})` }
                : { background: "#E5E7EB" }
            }
          />
        ))}
      </div>
      <p className="text-xs font-bold tracking-wide" style={{ color }}>
        {percent}% Complete
      </p>
    </div>
  )
}

// ── ShowCard ──────────────────────────────────────────────────────────────────

function ShowCard({
  show,
  colorIndex,
  onDelete,
}: {
  show: Show
  colorIndex: number
  onDelete: (id: string) => void
}) {
  const accent = ACCENT_COLORS[colorIndex % ACCENT_COLORS.length]
  const days = daysRemaining(show.date)
  const { text: dLabel, color: dColor } = daysLabel(days)
  const [confirmDelete, setConfirmDelete] = useState(false)

  return (
    <div className="relative flex-shrink-0 w-[290px] bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden group hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200">
      {/* accent top bar */}
      <div className="h-1.5 w-full" style={{ backgroundColor: accent.bar }} />

      <div className="p-5 space-y-3.5">
        {/* name + delete */}
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-bold text-[#1B2D5B] text-[15px] leading-snug line-clamp-2 flex-1">
            {show.name}
          </h3>
          <div className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
            {confirmDelete ? (
              <div className="flex items-center gap-1">
                <button
                  onClick={() => onDelete(show.id)}
                  className="text-[10px] font-bold text-red-500 hover:text-red-700 transition px-1.5 py-0.5 rounded bg-red-50"
                >
                  Remove
                </button>
                <button
                  onClick={() => setConfirmDelete(false)}
                  className="text-gray-400 hover:text-gray-600 transition"
                >
                  <X size={12} />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmDelete(true)}
                className="text-gray-300 hover:text-red-400 transition p-0.5 rounded"
                title="Remove show"
              >
                <Trash2 size={13} />
              </button>
            )}
          </div>
        </div>

        {/* location + date */}
        <div className="flex items-center gap-4 text-[13px] text-gray-500">
          <span className="flex items-center gap-1">
            <MapPin size={12} className="flex-shrink-0" style={{ color: accent.bar }} />
            {show.location}
          </span>
          <span className="flex items-center gap-1">
            <Calendar size={12} className="flex-shrink-0" style={{ color: accent.bar }} />
            {formatDate(show.date)}
          </span>
        </div>

        {/* days remaining */}
        <div
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold"
          style={{ backgroundColor: accent.light, color: dColor === "text-gray-400" ? "#9CA3AF" : undefined }}
        >
          <span className={dColor}>{dLabel}</span>
        </div>

        {/* progress bar */}
        <SegmentedBar percent={show.completionPercent} color={accent.bar} />
      </div>
    </div>
  )
}

// ── AddShowModal ──────────────────────────────────────────────────────────────

function AddShowModal({
  onClose,
  onAdded,
}: {
  onClose: () => void
  onAdded: (show: Show) => void
}) {
  const [name, setName] = useState("")
  const [location, setLocation] = useState("")
  const [date, setDate] = useState("")
  const [percent, setPercent] = useState(0)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const today = new Date().toISOString().split("T")[0]

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim() || !location.trim() || !date) {
      setError("Please fill in all fields.")
      return
    }
    setSaving(true)
    setError(null)
    try {
      const res = await fetch("/api/shows", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, location, date, completionPercent: percent }),
      })
      const text = await res.text()
      let data: Record<string, unknown> = {}
      try { data = JSON.parse(text) } catch { /* non-JSON body */ }

      if (!res.ok) {
        setError((data.error as string) ?? `Server error (${res.status}). Please try again.`)
        return
      }
      onAdded(data as unknown as Show)
      onClose()
    } catch {
      setError("Could not reach the server. Please try again.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: "rgba(15,23,42,0.45)", backdropFilter: "blur(4px)" }}
    >
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
        {/* header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div>
            <h2 className="text-base font-bold text-[#1B2D5B]">Add New Show</h2>
            <p className="text-xs text-gray-400 mt-0.5">Track your upcoming expo or event</p>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 flex items-center justify-center rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition"
          >
            <X size={15} />
          </button>
        </div>

        {/* form */}
        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
          {error && (
            <p className="text-xs text-red-500 bg-red-50 rounded-lg px-3 py-2">{error}</p>
          )}

          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">
              Show Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. B2B Growth Expo Manchester 2026"
              className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2.5 outline-none focus:border-[#2E7AF0] focus:ring-2 focus:ring-[#2E7AF0]/20 transition placeholder:text-gray-300"
              autoFocus
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">
                Location
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Manchester"
                className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2.5 outline-none focus:border-[#2E7AF0] focus:ring-2 focus:ring-[#2E7AF0]/20 transition placeholder:text-gray-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">
                Show Date
              </label>
              <input
                type="date"
                value={date}
                min={today}
                onChange={(e) => setDate(e.target.value)}
                className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2.5 outline-none focus:border-[#2E7AF0] focus:ring-2 focus:ring-[#2E7AF0]/20 transition text-gray-700"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wide">
              Completion — <span className="text-[#2E7AF0]">{percent}%</span>
            </label>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={percent}
              onChange={(e) => setPercent(Number(e.target.value))}
              className="w-full accent-[#2E7AF0]"
            />
            <div className="flex justify-between text-[10px] text-gray-300 mt-0.5">
              <span>0%</span>
              <span>50%</span>
              <span>100%</span>
            </div>
          </div>

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 text-sm font-semibold text-gray-500 hover:text-gray-700 border border-gray-200 rounded-xl py-2.5 hover:bg-gray-50 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#2E7AF0] hover:bg-[#1B2D5B] rounded-xl py-2.5 transition disabled:opacity-60"
            >
              {saving ? <Loader2 size={14} className="animate-spin" /> : null}
              {saving ? "Saving..." : "Add Show"}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── ShowCarousel ──────────────────────────────────────────────────────────────

export default function ShowCarousel() {
  const [shows, setShows] = useState<Show[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)

  useEffect(() => {
    fetch("/api/shows")
      .then(async (r) => {
        if (!r.ok) return
        const data = await r.json()
        if (Array.isArray(data)) setShows(data)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const handleAdded = useCallback((show: Show) => {
    setShows((prev) => [...prev, show].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()))
  }, [])

  const handleDelete = useCallback(async (id: string) => {
    setShows((prev) => prev.filter((s) => s.id !== id))
    await fetch(`/api/shows/${id}`, { method: "DELETE" })
  }, [])

  return (
    <>
      {modalOpen && (
        <AddShowModal onClose={() => setModalOpen(false)} onAdded={handleAdded} />
      )}

      <section className="max-w-7xl mx-auto px-6 pb-4">
        {/* section header */}
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-bold text-[#1B2D5B]">Your Shows</h2>
            <p className="text-xs text-gray-400 mt-0.5">Track and monitor your upcoming expos</p>
          </div>
          <button
            onClick={() => setModalOpen(true)}
            className="flex items-center gap-1.5 text-xs font-semibold text-[#2E7AF0] hover:text-white hover:bg-[#2E7AF0] border border-[#2E7AF0] rounded-full px-3 py-1.5 transition-all duration-200"
            title="Add a show"
          >
            <Plus size={13} />
            Add Show
          </button>
        </div>

        {/* carousel track */}
        {loading ? (
          <div className="flex items-center gap-2 py-6 text-gray-400 text-sm">
            <Loader2 size={15} className="animate-spin" />
            <span>Loading shows...</span>
          </div>
        ) : shows.length === 0 ? (
          <div
            onClick={() => setModalOpen(true)}
            className="flex flex-col items-center justify-center gap-3 border-2 border-dashed border-gray-200 rounded-2xl py-10 cursor-pointer hover:border-[#2E7AF0]/40 hover:bg-blue-50/30 transition-all group"
          >
            <div className="w-10 h-10 rounded-full bg-gray-100 group-hover:bg-[#2E7AF0]/10 flex items-center justify-center transition-colors">
              <Plus size={18} className="text-gray-400 group-hover:text-[#2E7AF0] transition-colors" />
            </div>
            <div className="text-center">
              <p className="text-sm font-semibold text-gray-500 group-hover:text-[#1B2D5B] transition-colors">
                No shows yet
              </p>
              <p className="text-xs text-gray-400 mt-0.5">Click to add your first show</p>
            </div>
          </div>
        ) : (
          <div
            className="flex gap-4 overflow-x-auto pb-2"
            style={{ scrollbarWidth: "none" }}
          >
            {shows.map((show, i) => (
              <ShowCard
                key={show.id}
                show={show}
                colorIndex={i}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </section>
    </>
  )
}
