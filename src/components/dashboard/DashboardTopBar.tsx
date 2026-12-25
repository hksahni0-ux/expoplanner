"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { Search, Bell, X, Loader2, ChevronRight, Mic, MicOff, Clock, BellOff } from "lucide-react"

interface Activity {
  id: string
  action: string
  detail: string | null
  createdAt: string
  user: { name: string | null; email: string }
}

interface Props {
  userName?: string | null
}

// ── helpers ──────────────────────────────────────────────────────────────────

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return "just now"
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 66)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  if (days === 1) return "yesterday"
  if (days < 7) return `${days}d ago`
  return new Date(dateStr).toLocaleDateString("en-US", { month: "short", day: "numeric" })
}

function initials(name: string | null, email: string): string {
  if (name) {
    const parts = name.trim().split(/\s+/)
    return parts.length >= 2
      ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
      : parts[0].slice(0, 2).toUpperCase()
  }
  return email.slice(0, 2).toUpperCase()
}

const AVATAR_COLORS = [
  "bg-blue-500", "bg-purple-500", "bg-emerald-500",
  "bg-orange-500", "bg-rose-500", "bg-teal-500",
]

function avatarColor(str: string): string {
  let hash = 0
  for (let i = 0; i < str.length; i++) hash = str.charCodeAt(i) + ((hash << 5) - hash)
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length]
}

// ── main component ────────────────────────────────────────────────────────────

export default function DashboardTopBar({ userName }: Props) {
  const firstName = userName ? (userName.trim().split(/\s+/)[0] || null) : null

  // search
  const [searchQuery, setSearchQuery] = useState("")
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchLoading, setSearchLoading] = useState(false)
  const [searchAnswer, setSearchAnswer] = useState<string | null>(null)
  const [searchError, setSearchError] = useState<string | null>(null)
  const searchPanelRef = useRef<HTMLDivElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)

  // voice
  const [listening, setListening] = useState(false)
  const recognitionRef = useRef<unknown>(null)

  // bell panel
  const [bellOpen, setBellOpen] = useState(false)
  const [bellTab, setBellTab] = useState<"notifications" | "activity">("notifications")
  const [activities, setActivities] = useState<Activity[]>([])
  const [feedLoading, setFeedLoading] = useState(false)
  const bellPanelRef = useRef<HTMLDivElement>(null)

  // close panels on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (searchOpen && searchPanelRef.current && !searchPanelRef.current.contains(e.target as Node)) {
        setSearchOpen(false)
      }
      if (bellOpen && bellPanelRef.current && !bellPanelRef.current.contains(e.target as Node)) {
        setBellOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClick)
    return () => document.removeEventListener("mousedown", handleClick)
  }, [searchOpen, bellOpen])

  // auto-focus search on open
  useEffect(() => {
    if (searchOpen) searchInputRef.current?.focus()
  }, [searchOpen])

  // ── search ──
  const handleSearch = useCallback(async () => {
    const q = searchQuery.trim()
    if (!q) return
    setSearchLoading(true)
    setSearchAnswer(null)
    setSearchError(null)
    try {
      const res = await fetch("/api/ai-search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: q }),
      })
      const data = await res.json()
      if (!res.ok) setSearchError(data.error ?? "Something went wrong.")
      else setSearchAnswer(data.answer)
    } catch {
      setSearchError("Network error. Please try again.")
    } finally {
      setSearchLoading(false)
    }
  }, [searchQuery])

  function clearSearch() {
    setSearchQuery("")
    setSearchAnswer(null)
    setSearchError(null)
    searchInputRef.current?.focus()
  }

  // ── voice input ──
  function toggleVoice() {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const SpeechRecognition = (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition
    if (!SpeechRecognition) return

    if (listening) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ;(recognitionRef.current as any)?.stop()
      setListening(false)
      return
    }

    const rec = new SpeechRecognition()
    rec.lang = "en-US"
    rec.interimResults = false
    rec.maxAlternatives = 1

    rec.onresult = (e: { results: { [x: string]: { [x: string]: { transcript: string } } } }) => {
      const transcript = e.results[0][0].transcript
      setSearchQuery(transcript)
      setSearchOpen(true)
      setListening(false)
    }
    rec.onerror = () => setListening(false)
    rec.onend = () => setListening(false)

    recognitionRef.current = rec
    rec.start()
    setListening(true)
    setSearchOpen(true)
  }

  // ── bell / activity ──
  const openBell = useCallback(async () => {
    setBellOpen(true)
    if (activities.length === 0) {
      setFeedLoading(true)
      try {
        const res = await fetch("/api/activities")
        if (res.ok) setActivities(await res.json())
      } finally {
        setFeedLoading(false)
      }
    }
  }, [activities.length])

  const clearActivities = useCallback(async () => {
    try {
      const res = await fetch("/api/activities", {
        method: "DELETE",
      })
      if (res.ok) {
        setActivities([])
      }
    } catch (error) {
      console.error("Failed to clear activities:", error)
    }
  }, [])

  // ── render ────────────────────────────────────────────────────────────────
  return (
    <div className="bg-transparent">
      <div className="max-w-7xl mx-auto px-6 py-5 flex items-center gap-5">

        {/* ── Welcome ── */}
        <div className="flex-shrink-0">
          <p className="text-[#1B2D5B] font-extrabold text-3xl leading-none tracking-tight">
            Welcome
            {firstName && (
              <>
                ,{" "}
                <span className="text-[#2E7AF0]">{firstName}</span>
              </>
            )}
          </p>
        </div>

        {/* ── AI Search bar ── */}
        <div ref={searchPanelRef} className="flex-1 relative">
          {/* input pill */}
          <div
            className="flex items-center gap-2 bg-white rounded-full px-4 py-2.5 transition-all duration-300"
            style={{
              border: "1.5px solid #2E7AF0",
              boxShadow: searchOpen
                ? "0 0 0 4px rgba(46,122,240,0.18), 0 0 24px rgba(46,122,240,0.25)"
                : "0 0 0 3px rgba(46,122,240,0.12), 0 0 14px rgba(46,122,240,0.15)",
            }}
          >
            <Search size={15} className="text-[#2E7AF0] flex-shrink-0" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              placeholder="Search anything..."
              className="flex-1 bg-transparent text-sm text-gray-700 placeholder:text-gray-400 outline-none min-w-0"
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSearch()
                if (e.key === "Escape") { setSearchOpen(false); setSearchQuery("") }
              }}
            />
            {searchQuery && (
              <button onClick={clearSearch} className="text-gray-400 hover:text-gray-500 transition flex-shrink-0">
                <X size={13} />
              </button>
            )}
            {/* mic button */}
            <button
              onClick={toggleVoice}
              title={listening ? "Stop listening" : "Search by voice"}
              className={`flex-shrink-0 w-6 h-6 flex items-center justify-center rounded-full transition-all duration-200 ${
                listening
                  ? "bg-red-500 text-white animate-pulse"
                  : "text-gray-400 hover:text-[#2E7AF0] hover:bg-blue-50"
              }`}
            >
              {listening ? <MicOff size={13} /> : <Mic size={13} />}
            </button>
          </div>

          {/* results dropdown */}
          {searchOpen && (searchAnswer || searchLoading || searchError || searchQuery) && (
            <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden z-50">
              <div className="flex items-center justify-between px-4 py-3 border-b border-gray-50">
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded-full bg-gradient-to-br from-[#2E7AF0] to-[#1B2D5B] flex items-center justify-center">
                    <span className="text-white text-[9px] font-bold">AI</span>
                  </div>
                  <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">AI Assistant</span>
                </div>
                {searchQuery && !searchLoading && (
                  <button
                    onClick={handleSearch}
                    className="flex items-center gap-1 text-xs font-semibold text-[#2E7AF0] hover:text-[#1B2D5B] transition"
                  >
                    Search <ChevronRight size={12} />
                  </button>
                )}
              </div>

              <div className="px-4 py-4 min-h-[56px]">
                {searchLoading && (
                  <div className="flex items-center gap-2 text-gray-400 text-sm">
                    <Loader2 size={15} className="animate-spin" />
                    <span>Thinking...</span>
                  </div>
                )}
                {searchError && <p className="text-sm text-red-500">{searchError}</p>}
                {searchAnswer && !searchLoading && (
                  <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">{searchAnswer}</p>
                )}
                {!searchAnswer && !searchLoading && !searchError && searchQuery && (
                  <p className="text-sm text-gray-400">
                    Press{" "}
                    <kbd className="px-1.5 py-0.5 bg-gray-100 rounded text-xs font-mono">Enter</kbd>{" "}
                    to search
                  </p>
                )}
              </div>

              <div className="px-4 py-2 border-t border-gray-50 flex items-center gap-1">
                <span className="text-[10px] text-gray-300">Powered by</span>
                <span className="text-[10px] font-semibold text-gray-400">Claude AI</span>
              </div>
            </div>
          )}
        </div>

        {/* ── Bell icon ── */}
        <div ref={bellPanelRef} className="relative flex-shrink-0">
          <button
            onClick={() => (bellOpen ? setBellOpen(false) : openBell())}
            className={`relative w-10 h-10 flex items-center justify-center rounded-full transition-all duration-200 ${
              bellOpen
                ? "bg-[#2E7AF0] text-white shadow-lg"
                : "bg-white text-gray-500 hover:text-[#2E7AF0] border border-gray-200 hover:border-[#2E7AF0] shadow-sm"
            }`}
            title="Notifications & Activity"
          >
            <Bell size={17} />
            {activities.length > 0 && !bellOpen && (
              <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 bg-red-500 rounded-full border-2 border-white" />
            )}
          </button>

          {/* Bell dropdown */}
          {bellOpen && (
            <div className="absolute top-full right-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden z-50">
              {/* tabs */}
              <div className="flex border-b border-gray-100">
                <button
                  onClick={() => setBellTab("notifications")}
                  className={`flex-1 py-3 text-xs font-semibold tracking-wide transition-colors ${
                    bellTab === "notifications"
                      ? "text-[#2E7AF0] border-b-2 border-[#2E7AF0] -mb-px"
                      : "text-gray-400 hover:text-gray-600"
                  }`}
                >
                  Notifications
                </button>
                <button
                  onClick={() => setBellTab("activity")}
                  className={`flex-1 py-3 text-xs font-semibold tracking-wide transition-colors ${
                    bellTab === "activity"
                      ? "text-[#2E7AF0] border-b-2 border-[#2E7AF0] -mb-px"
                      : "text-gray-400 hover:text-gray-600"
                  }`}
                >
                  Activity Feed
                </button>
                <button
                  onClick={() => setBellOpen(false)}
                  className="px-3 text-gray-400 hover:text-gray-600 transition"
                >
                  <X size={13} />
                </button>
              </div>

              {/* tab content */}
              <div className="max-h-96 overflow-y-auto">

                {/* ── Notifications tab ── */}
                {bellTab === "notifications" && (
                  <div className="flex flex-col items-center justify-center py-12 gap-3 text-center px-6">
                    <div className="w-12 h-12 rounded-full bg-gray-50 flex items-center justify-center">
                      <BellOff size={20} className="text-gray-300" />
                    </div>
                    <p className="text-sm font-medium text-gray-400">No new notifications</p>
                    <p className="text-xs text-gray-300">You&apos;re all caught up!</p>
                  </div>
                )}

                {/* ── Activity Feed tab ── */}
                {bellTab === "activity" && (
                  <>
                    {feedLoading && (
                      <div className="flex items-center justify-center gap-2 py-10 text-gray-400 text-sm">
                        <Loader2 size={16} className="animate-spin" />
                        <span>Loading...</span>
                      </div>
                    )}
                    {!feedLoading && activities.length === 0 && (
                      <div className="flex flex-col items-center justify-center py-12 gap-3 text-center px-6">
                        <div className="w-12 h-12 rounded-full bg-gray-50 flex items-center justify-center">
                          <Clock size={20} className="text-gray-300" />
                        </div>
                        <p className="text-sm font-medium text-gray-400">No activity yet</p>
                      </div>
                    )}
                    {!feedLoading && activities.length > 0 && (
                      <div className="flex justify-end px-4 py-2">
                        <button
                          onClick={() => {
                            fetch('/api/activities', { method: 'DELETE' })
                              .then(res => res.json())
                              .then(data => {
                                if (data.message) {
                                  setActivities([])
                                }
                              })
                              .catch(err => console.error('Failed to clear activities:', err))
                          }}
                          className="text-sm text-red-500 hover:text-red-700 transition hover:underline"
                        >
                          Clear all
                        </button>
                      </div>
                    )}
                    {!feedLoading && activities.map((act, i) => {
                      const displayName = act.user.name ?? act.user.email
                      const ini = initials(act.user.name, act.user.email)
                      const color = avatarColor(act.user.email)
                      return (
                        <div
                          key={act.id}
                          className={`flex items-start gap-3 px-4 py-3 hover:bg-gray-50/60 transition-colors ${
                            i !== activities.length - 1 ? "border-b border-gray-50" : ""
                          }`}
                        >
                          <div className={`flex-shrink-0 w-8 h-8 rounded-full ${color} flex items-center justify-center text-white text-[11px] font-bold`}>
                            {ini}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm text-gray-800 leading-snug">
                              <span className="font-semibold">{displayName}</span>
                              {" "}
                              <span className="text-gray-500">{act.action.toLowerCase()}</span>
                              {act.detail && <span className="text-gray-500"> — {act.detail}</span>}
                            </p>
                            <p className="text-[11px] text-gray-400 mt-0.5">{timeAgo(act.createdAt)}</p>
                          </div>
                        </div>
                      )
                    })}
                  </>
                )}
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  )
}
