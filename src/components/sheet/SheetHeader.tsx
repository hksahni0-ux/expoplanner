"use client"

import { CheckCircle2, Loader2 } from "lucide-react"

interface Props {
  moduleName: string
  saveStatus: "idle" | "saving" | "saved"
  lastSaved: Date | null
}

export default function SheetHeader({ moduleName, saveStatus, lastSaved }: Props) {
  const formattedTime = lastSaved
    ? lastSaved.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    : null

  return (
    <div className="flex items-center justify-between px-4 py-2 bg-[#1B2D5B] border-b border-white/10">
      <div className="flex items-center">
        <span className="text-white font-semibold text-sm">{moduleName}</span>
      </div>

      <div className="flex items-center gap-1.5 text-xs">
        {saveStatus === "saving" && (
          <>
            <Loader2 size={13} className="animate-spin text-blue-300" />
            <span className="text-blue-300">Saving…</span>
          </>
        )}
        {saveStatus === "saved" && formattedTime && (
          <>
            <CheckCircle2 size={13} className="text-green-400" />
            <span className="text-green-400">Saved at {formattedTime}</span>
          </>
        )}
        {saveStatus === "idle" && (
          <span className="text-blue-300/50">All changes saved</span>
        )}
      </div>
    </div>
  )
}
