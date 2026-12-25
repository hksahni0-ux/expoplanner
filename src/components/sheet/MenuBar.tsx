"use client"

import { useEffect, useRef, useState } from "react"
import type { WorkbookInstance } from "@fortune-sheet/react"

interface MenuBarProps {
  onSave: () => void
  onExportCSV: () => void
  onImportCSV: () => void
  moduleName: string
  workbookRef: React.RefObject<WorkbookInstance | null>
}

const MENUS = [
  {
    label: "File",
    items: [
      { label: "Save", action: "save", shortcut: "⌘S" },
      { label: "Export as CSV", action: "csv" },
      { label: "Import CSV", action: "importCsv" },
      { divider: true },
      { label: "Print…", action: "print", shortcut: "⌘P" },
    ],
  },
  {
    label: "Edit",
    items: [
      { label: "Undo", action: "undo", shortcut: "⌘Z" },
      { label: "Redo", action: "redo", shortcut: "⌘Y" },
      { divider: true },
      { label: "Cut", action: "cut", shortcut: "⌘X" },
      { label: "Copy", action: "copy", shortcut: "⌘C" },
      { label: "Paste", action: "paste", shortcut: "⌘V" },
      { divider: true },
      { label: "Find & Replace", action: "findReplace", shortcut: "⌘H" },
    ],
  },
  {
    label: "View",
    items: [
      { label: "Freeze first row", action: "freezeRow" },
      { label: "Freeze first column", action: "freezeCol" },
    ],
  },
  {
    label: "Insert",
    items: [
      { label: "Row above", action: "rowAbove" },
      { label: "Row below", action: "rowBelow" },
      { divider: true },
      { label: "Column left", action: "colLeft" },
      { label: "Column right", action: "colRight" },
    ],
  },
  {
    label: "Format",
    items: [
      { label: "Bold", action: "bold", shortcut: "⌘B" },
      { label: "Italic", action: "italic", shortcut: "⌘I" },
      { label: "Strikethrough", action: "strike" },
      { divider: true },
      { label: "Wrap text", action: "wrap" },
      { label: "Align left", action: "alignLeft" },
      { label: "Align center", action: "alignCenter" },
      { label: "Align right", action: "alignRight" },
    ],
  },
  {
    label: "Data",
    items: [
      { label: "Sort A → Z", action: "sortAsc" },
      { label: "Sort Z → A", action: "sortDesc" },
      { divider: true },
      { label: "Filter", action: "filter" },
    ],
  },
  {
    label: "Tools",
    items: [
      { label: "Spell check", action: "spellCheck" },
    ],
  },
  {
    label: "Extensions",
    items: [
      { label: "Add-ons", action: "addons" },
    ],
  },
] as const

export default function MenuBar({ onSave, onExportCSV, onImportCSV, workbookRef }: MenuBarProps) {
  const [openMenu, setOpenMenu] = useState<string | null>(null)
  const barRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setOpenMenu(null)
      }
    }
    document.addEventListener("mousedown", handleClick)
    return () => document.removeEventListener("mousedown", handleClick)
  }, [])

  /** Dispatch a keyboard event to the document so FortuneSheet's global listeners handle it */
  function simulateKey(key: string, ctrlKey = false, shiftKey = false) {
    document.dispatchEvent(
      new KeyboardEvent("keydown", { key, ctrlKey, shiftKey, bubbles: true, cancelable: true })
    )
  }

  /** Apply / toggle a cell-style property on the current selection */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  function applyFormat(attr: string, onVal: any, offVal: any = 0) {
    const wb = workbookRef.current
    const sel = wb?.getSelection()
    if (!sel?.length) return
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const cur = wb?.getCellValue(sel[0].row[0], sel[0].column[0], { type: attr as any })
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    wb?.setCellFormatByRange(attr as any, cur === onVal ? offVal : onVal, sel as any)
  }

  /** Set a cell-style property to a fixed value on the current selection */
  function setFormat(attr: string, val: number) {
    const wb = workbookRef.current
    const sel = wb?.getSelection()
    if (!sel?.length) return
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    wb?.setCellFormatByRange(attr as any, val, sel as any)
  }

  function handleAction(action: string) {
    setOpenMenu(null)
    const wb = workbookRef.current

    switch (action) {
      // ── File ────────────────────────────────────────────────
      case "save":        onSave(); break
      case "csv":         onExportCSV(); break
      case "importCsv":   onImportCSV(); break
      case "print":       window.print(); break

      // ── Edit ────────────────────────────────────────────────
      case "undo":        wb?.handleUndo(); break
      case "redo":        wb?.handleRedo(); break
      case "cut":         simulateKey("x", true); break
      case "copy":        simulateKey("c", true); break
      case "paste":       simulateKey("v", true); break
      case "findReplace": simulateKey("h", true); break

      // ── View ────────────────────────────────────────────────
      case "freezeRow": wb?.freeze("row",    { row: 0, column: 0 }); break
      case "freezeCol": wb?.freeze("column", { row: 0, column: 0 }); break

      // ── Insert ──────────────────────────────────────────────
      case "rowAbove":
      case "rowBelow":
      case "colLeft":
      case "colRight": {
        const sel = wb?.getSelection()
        if (!sel?.length) break
        const row = sel[0].row[0]
        const col = sel[0].column[0]
        // FortuneSheet expects direction strings "top"/"bottom" for rows and "left"/"right" for columns.
        if (action === "rowAbove")   wb?.insertRowOrColumn("row",    row, 1, "top")
        if (action === "rowBelow")   wb?.insertRowOrColumn("row",    row, 1, "bottom")
        if (action === "colLeft")   wb?.insertRowOrColumn("column", col, 1, "left")
        if (action === "colRight")  wb?.insertRowOrColumn("column", col, 1, "right")
        break
      }

      // ── Format ──────────────────────────────────────────────
      // bl=bold, it=italic, cl=strikethrough, tb=wrap(2=wrap), ht=h-align(1/2/3)
      case "bold":        applyFormat("bl", 1); break
      case "italic":      applyFormat("it", 1); break
      case "strike":      applyFormat("cl", 1); break
      case "wrap":        applyFormat("tb", 2); break
      case "alignLeft":   setFormat("ht", 1); break
      case "alignCenter": setFormat("ht", 2); break
      case "alignRight":  setFormat("ht", 3); break

      // ── Data ────────────────────────────────────────────────
      // FortuneSheet handles sort/filter through its toolbar; simulate shortcuts as fallback
      case "sortAsc":  simulateKey("a", false, true); break
      case "sortDesc": simulateKey("z", false, true); break
      case "filter":   simulateKey("l", true,  true); break

      default: break
    }
  }

  return (
    <div ref={barRef} className="flex items-center bg-[#f8f9fa] border-b border-gray-200 px-1 select-none">
      {MENUS.map((menu) => (
        <div key={menu.label} className="relative">
          <button
            className={`px-3 py-1.5 text-[13px] rounded transition-colors ${
              openMenu === menu.label
                ? "bg-[#2E7AF0] text-white"
                : "text-gray-700 hover:bg-gray-200"
            }`}
            onClick={() =>
              setOpenMenu(openMenu === menu.label ? null : menu.label)
            }
          >
            {menu.label}
          </button>

          {openMenu === menu.label && (
            <div className="absolute left-0 top-full mt-0.5 bg-white border border-gray-200 rounded-lg shadow-xl z-[10001] min-w-[200px] py-1">
              {menu.items.map((item, i) =>
                "divider" in item ? (
                  <div key={i} className="my-1 border-t border-gray-100" />
                ) : (
                  <button
                    key={item.label}
                    onClick={() => handleAction(item.action)}
                    className="w-full text-left px-4 py-1.5 text-[13px] text-gray-700 hover:bg-[#2E7AF0] hover:text-white flex justify-between items-center transition-colors"
                  >
                    <span>{item.label}</span>
                    {"shortcut" in item && item.shortcut && (
                      <span className="text-xs text-gray-400 ml-6 group-hover:text-white">{item.shortcut}</span>
                    )}
                  </button>
                )
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
