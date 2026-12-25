"use client"

import Link from "next/link"
import Image from "next/image"
import { usePathname } from "next/navigation"
import { useState, useEffect } from "react"
import {
  LayoutDashboard,
  Users, Calendar, ClipboardList, List, Handshake,
} from "lucide-react"
import { MODULES } from "@/lib/modules"
import { useSideRail } from "@/contexts/SideRailContext"

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ICON_MAP: Record<string, React.ElementType<any>> = {
  Users,
  Calendar,
  ClipboardList,
  List,
  Handshake,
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

function NavItem({
  href,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  icon: Icon,
  label,
  active,
  expanded,
  onNavigate,
}: {
  href: string
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  icon: React.ElementType<any>
  label: string
  active: boolean
  expanded: boolean
  onNavigate: () => void
}) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      title={!expanded ? label : undefined}
      className={[
        "flex items-center mx-2 rounded-xl transition-all duration-150 mb-0.5 overflow-hidden",
        expanded ? "gap-3 px-3 py-2.5" : "justify-center py-2.5",
        active
          ? "bg-[#2E7AF0] text-white shadow-sm"
          : "text-blue-200/70 hover:text-white hover:bg-white/10",
      ].join(" ")}
    >
      <div className="flex-shrink-0">
        <Icon size={18} strokeWidth={active ? 2.2 : 1.8} />
      </div>
      {expanded && (
        <span className="text-[13px] font-medium whitespace-nowrap overflow-hidden text-ellipsis leading-snug">
          {label}
        </span>
      )}
    </Link>
  )
}

export default function SideRail() {
  const pathname = usePathname()
  const { expanded, setExpanded } = useSideRail()

  return (
    <aside
      className="flex-shrink-0 flex flex-col bg-[#1B2D5B] h-full z-40 overflow-hidden border-r border-white/[0.08]"
      style={{
        width: expanded ? 240 : 56,
        minWidth: expanded ? 240 : 56,
        transition: "width 0.25s ease, min-width 0.25s ease",
      }}
      onMouseEnter={() => setExpanded(true)}
      onMouseLeave={() => setExpanded(false)}
    >
      {/* Branding — logo + title + tagline */}
      <Link
        href="/dashboard"
        onClick={() => setExpanded(false)}
        className={[
          "flex items-center flex-shrink-0 h-[61px] hover:bg-white/10 transition-colors overflow-hidden",
          expanded ? "gap-3 px-3" : "justify-center",
        ].join(" ")}
      >
        <div className="flex-shrink-0 logo-shimmer rounded-md overflow-hidden">
          <Image
            src="/images/expoplannerblue.png"
            alt="Expo Planner"
            width={44}
            height={44}
            className="object-contain"
          />
        </div>
        {expanded && (
          <div className="flex flex-col justify-center min-w-0">
            <span className="text-white font-bold text-xl leading-tight tracking-tight whitespace-nowrap">
              Expo Planner
            </span>
            <p className="text-blue-300 text-[10px] italic tracking-wide mt-0.5 h-[14px] whitespace-nowrap">
              <Typewriter text="Your Event, Perfectly Planned" />
            </p>
          </div>
        )}
      </Link>

      <div className="mx-3 border-t border-white/[0.12] mb-2" />

      {/* Nav items */}
      <NavItem
        href="/dashboard"
        icon={LayoutDashboard}
        label="Dashboard"
        active={pathname === "/dashboard"}
        expanded={expanded}
        onNavigate={() => setExpanded(false)}
      />

      <nav className="flex flex-col mt-1">
        {MODULES.map((mod) => {
          const Icon = ICON_MAP[mod.icon] ?? ClipboardList
          return (
            <NavItem
              key={mod.slug}
              href={`/module/${mod.slug}`}
              icon={Icon}
              label={mod.name}
              active={pathname === `/module/${mod.slug}`}
              expanded={expanded}
              onNavigate={() => setExpanded(false)}
            />
          )
        })}
      </nav>

    </aside>
  )
}
