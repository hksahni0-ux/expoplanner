"use client"

import { signOut } from "next-auth/react"
import Link from "next/link"
import { LogOut, ShieldAlert, Check, X } from "lucide-react"
import { useState, useEffect, useRef } from "react"
import { useSideRail } from "@/contexts/SideRailContext"

interface Props {
  isAdmin?: boolean
  pendingRequestCount?: number
}

function Typewriter({ text }: { text: string }) {
  const [displayed, setDisplayed] = useState("")
  const [done, setDone] = useState(false)
  const [cycle, setCycle] = useState(0)

  useEffect(() => {
    const id = setInterval(() => setCycle((c) => c + 1), 10000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    setDisplayed("")
    setDone(false)
    let i = 0
    const id = setInterval(() => {
      i++
      setDisplayed(text.slice(0, i))
      if (i >= text.length) { clearInterval(id); setDone(true) }
    }, 55)
    return () => clearInterval(id)
  }, [text, cycle])

  return (
    <>
      {displayed}
      {!done && <span className="caret-blink">|</span>}
    </>
  )
}

function DigitalClock() {
  const [time, setTime] = useState("")

  useEffect(() => {
    function tick() {
      const now = new Date()
      const hh = String(now.getHours()).padStart(2, "0")
      const mm = String(now.getMinutes()).padStart(2, "0")
      const ss = String(now.getSeconds()).padStart(2, "0")
      setTime(`${hh}:${mm}:${ss}`)
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [])

  if (!time) return null

  return (
    <span className="text-white font-mono font-semibold text-sm tracking-widest tabular-nums hidden sm:block">
      {time}
    </span>
  )
}

export default function DashboardHeader({ isAdmin, pendingRequestCount }: Props) {
  const { expanded } = useSideRail()
  const [confirming, setConfirming] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  function handleSignOutClick() {
    setConfirming(true)
    timerRef.current = setTimeout(() => setConfirming(false), 4000)
  }

  function handleConfirm() {
    if (timerRef.current) clearTimeout(timerRef.current)
    signOut({ callbackUrl: "/login" })
  }

  function handleCancel() {
    if (timerRef.current) clearTimeout(timerRef.current)
    setConfirming(false)
  }

  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current) }, [])

  return (
    <header className="bg-[#1B2D5B] shadow-lg">
      <div className="w-full pl-3 pr-6 py-2.5 flex items-center justify-between">

        {/* Branding — visible only when the side rail is collapsed */}
        {!expanded ? (
          <div className="flex flex-col justify-center">
            <span className="text-white font-bold text-2xl leading-tight tracking-tight">
              Expo Planner
            </span>
            <p className="text-blue-300 text-[10px] italic tracking-wide mt-0.5 h-[14px]">
              <Typewriter text="Your Event, Perfectly Planned" />
            </p>
          </div>
        ) : (
          <div />
        )}

        {/* Right-side controls */}
        <div className="flex items-center gap-3">
          <DigitalClock />

          {isAdmin && (
            <Link
              href="/admin/access-requests"
              className="relative flex items-center gap-1.5 text-sm text-blue-200 hover:text-white transition px-3 py-2 rounded-lg hover:bg-white/10"
            >
              <ShieldAlert size={15} />
              <span className="hidden sm:inline">Access Requests</span>
              {!!pendingRequestCount && pendingRequestCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] flex items-center justify-center bg-red-500 text-white text-[10px] font-bold rounded-full px-1">
                  {pendingRequestCount}
                </span>
              )}
            </Link>
          )}

          {confirming ? (
            <div className="flex items-center gap-1.5 bg-white/10 rounded-lg px-3 py-2">
              <span className="text-white text-sm font-medium hidden sm:inline">Sign out?</span>
              <button
                onClick={handleConfirm}
                className="flex items-center gap-1 text-xs font-semibold text-white bg-red-500 hover:bg-red-600 transition px-2.5 py-1 rounded-md"
              >
                <Check size={13} />
                Yes
              </button>
              <button
                onClick={handleCancel}
                className="flex items-center gap-1 text-xs font-semibold text-blue-200 hover:text-white transition px-2.5 py-1 rounded-md hover:bg-white/10"
              >
                <X size={13} />
                No
              </button>
            </div>
          ) : (
            <button
              onClick={handleSignOutClick}
              className="flex items-center gap-2 text-sm text-blue-200 hover:text-white transition px-3 py-2 rounded-lg hover:bg-white/10"
            >
              <LogOut size={15} />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          )}
        </div>

      </div>
    </header>
  )
}
