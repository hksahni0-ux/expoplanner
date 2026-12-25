"use client"

import { useCallback, useEffect, useRef, useState, type MutableRefObject } from "react"
import dynamic from "next/dynamic"
import type { Sheet as FSSheet } from "@fortune-sheet/core"
import type { WorkbookInstance } from "@fortune-sheet/react"
import SheetHeader from "./SheetHeader"
import MenuBar from "./MenuBar"
import PasswordAccessBanner from "./PasswordAccessBanner"
import LoadingSpinner from "@/components/ui/LoadingSpinner"

// WorkbookClient is imported dynamically (ssr:false) because FortuneSheet uses
// canvas and other browser-only APIs. It exposes the workbook API via onApiReady
// instead of a forwarded ref because Next.js dynamic() does not forward refs.
const WorkbookDynamic = dynamic(
  () => import("./WorkbookClient"),
  { ssr: false, loading: () => <LoadingSpinner message="Loading spreadsheet…" /> }
)

interface SheetRow {
  id: string
  name: string
  data: unknown
  updatedAt: string
}

interface Props {
  moduleSlug: string
  moduleName: string
  sheetRecord: SheetRow
  initialSheets: FSSheet[]
  isPlatformAccess?: boolean
  userHasPasswordAccess?: boolean
  accessRequestStatus?: string | null
  isAdmin?: boolean
}

type SaveStatus = "idle" | "saving" | "saved"

export default function SheetWrapper({
  moduleSlug, moduleName, sheetRecord, initialSheets,
  isPlatformAccess, userHasPasswordAccess, accessRequestStatus,
}: Props) {
  // Holds WorkbookClient's own stable ref. FortuneSheet rebuilds its API object
  // on every context change (useImperativeHandle), so we keep the ref itself
  // rather than a snapshot, ensuring .current always returns the live API.
  const innerApiRef = useRef<MutableRefObject<WorkbookInstance | null> | null>(null)
  const handleApiReady = useCallback((apiRef: MutableRefObject<WorkbookInstance | null>) => {
    innerApiRef.current = apiRef
  }, [])
  // Stable proxy with a getter — MenuBar calls workbookRef.current.method()
  // and always reaches the latest FortuneSheet API instance.
  const workbookRef = useRef<{ readonly current: WorkbookInstance | null }>({
    get current(): WorkbookInstance | null {
      return innerApiRef.current?.current ?? null
    },
  }).current

  const [sheets, setSheets] = useState<FSSheet[]>(initialSheets)
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle")
  const [lastSaved, setLastSaved] = useState<Date | null>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const pendingRef = useRef<FSSheet[]>(initialSheets)
  // FortuneSheet fires onChange during its own init — ignore everything for the first second
  const readyToSave = useRef(false)
  // Track whether there are unsaved changes to flush on unmount
  const isDirty = useRef(false)

  useEffect(() => {
    const t = setTimeout(() => { readyToSave.current = true }, 1000)
    return () => clearTimeout(t)
  }, [])

  const saveNow = useCallback(async (data: FSSheet[]) => {
    isDirty.current = false
    setSaveStatus("saving")
    try {
      await fetch(`/api/sheets/${sheetRecord.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sheets: data }),
      })
      setLastSaved(new Date())
      setSaveStatus("saved")
    } catch {
      setSaveStatus("idle")
    }
  }, [sheetRecord.id])

  // Flush unsaved changes when the user navigates away before the debounce fires
  useEffect(() => {
    return () => {
      if (!isDirty.current) return
      if (timerRef.current) clearTimeout(timerRef.current)
      fetch(`/api/sheets/${sheetRecord.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sheets: pendingRef.current }),
        keepalive: true,
      }).catch(() => {})
    }
  }, [sheetRecord.id])

  const handleChange = useCallback((updatedSheets: FSSheet[]) => {
    // Completely ignore all onChange calls FortuneSheet fires during its own initialization.
    if (!readyToSave.current) return
    setSheets(updatedSheets)
    pendingRef.current = updatedSheets
    isDirty.current = true
    setSaveStatus("saving")
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => {
      saveNow(pendingRef.current)
    }, 500)
  }, [saveNow])

  function handleManualSave() {
    if (timerRef.current) clearTimeout(timerRef.current)
    isDirty.current = false
    saveNow(pendingRef.current)
  }

  const handleExportCSV = useCallback(() => {
    const ws = sheets[0]
    if (!ws?.celldata) return

    const maxR = Math.max(...ws.celldata.map((c) => c.r)) + 1
    const maxC = Math.max(...ws.celldata.map((c) => c.c)) + 1
    const grid: string[][] = Array.from({ length: maxR }, () => Array(maxC).fill(""))

    ws.celldata.forEach(({ r, c, v }) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const cell = v as any
      grid[r][c] = String(cell?.m ?? cell?.v ?? "")
    })

    const csv = grid.map((row) =>
      row.map((cell: string) => `"${cell.replace(/"/g, '""')}"`).join(",")
    ).join("\n")

    const blob = new Blob([csv], { type: "text/csv" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `${moduleSlug}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }, [moduleSlug, sheets])

  const handleImportCSV = useCallback(() => {
    const input = document.createElement("input")
    input.type = "file"
    input.accept = ".csv,text/csv"
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (!file) return
      
      const text = await file.text()
      const rows = text.split("\n").map(row => 
        row.split(",").map(cell => cell.replace(/^"|"$/g, '').replace(/""/g, '"'))
      )
      
      const wb = workbookRef.current
      if (!wb) return
      
      // Clear existing data and import new data
      const celldata = rows.flatMap((row, r) => 
        row.map((v, c) => ({ r, c, v: { m: v, v: v } }))
      )
      
      // Update the first sheet with imported data
      const updatedSheets = [...sheets]
      if (updatedSheets[0]) {
        updatedSheets[0] = {
          ...updatedSheets[0],
          celldata,
          row: rows.length,
          column: rows[0]?.length || 0,
        }
        setSheets(updatedSheets)
        pendingRef.current = updatedSheets
        isDirty.current = true
        setSaveStatus("saving")
        if (timerRef.current) clearTimeout(timerRef.current)
        timerRef.current = setTimeout(() => {
          saveNow(pendingRef.current)
        }, 500)
      }
    }
    input.click()
  }, [sheets, saveNow])

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <SheetHeader moduleName={moduleName} saveStatus={saveStatus} lastSaved={lastSaved} />
      <MenuBar
        onSave={handleManualSave}
        onExportCSV={handleExportCSV}
        onImportCSV={handleImportCSV}
        moduleName={moduleName}
        workbookRef={workbookRef}
      />
      {isPlatformAccess && !userHasPasswordAccess && (
        <PasswordAccessBanner accessRequestStatus={accessRequestStatus ?? null} />
      )}

      <div style={{ flex: 1, position: "relative", minHeight: 0 }}>
        <WorkbookDynamic
          data={sheets}
          onChange={handleChange}
          onApiReady={handleApiReady}
          showToolbar={true}
          showFormulaBar={true}
          showSheetTabs={true}
          lang="en"
          cellContextMenu={[
            "copy", "paste", "|",
            "delete-row", "delete-column",
            "hide-row", "hide-column",
            "set-row-height", "set-column-width", "|",
            "clear", "sort", "orderAZ", "orderZA",
            "filter",
          ]}
        />
      </div>
    </div>
  )
}
