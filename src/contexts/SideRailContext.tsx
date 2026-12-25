"use client"

import { createContext, useContext, useState } from "react"

interface SideRailCtx {
  expanded: boolean
  setExpanded: (v: boolean) => void
}

const SideRailContext = createContext<SideRailCtx>({
  expanded: false,
  setExpanded: () => {},
})

export const useSideRail = () => useContext(SideRailContext)

export function SideRailProvider({ children }: { children: React.ReactNode }) {
  const [expanded, setExpanded] = useState(false)
  return (
    <SideRailContext.Provider value={{ expanded, setExpanded }}>
      {children}
    </SideRailContext.Provider>
  )
}
