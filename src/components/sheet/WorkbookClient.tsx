"use client"

/**
 * Thin client-only wrapper around FortuneSheet's Workbook.
 * This file is the target of a dynamic() import in SheetWrapper so FortuneSheet
 * never runs during SSR (it uses canvas and other browser-only APIs).
 *
 * It takes an `onApiReady` callback instead of a forwarded ref because
 * Next.js dynamic() does not forward refs through its ssr:false HOC wrapper.
 * After FortuneSheet finishes initialising (300 ms after mount) we call
 * `onApiReady` with its stable MutableRefObject so callers always reach the
 * latest API even after FortuneSheet rebuilds it on each context change.
 */

import { useEffect, useRef, type MutableRefObject } from "react"
import { Workbook } from "@fortune-sheet/react"
import type { WorkbookInstance } from "@fortune-sheet/react"
import type { Sheet } from "@fortune-sheet/core"
import "@fortune-sheet/react/dist/index.css"

interface Props {
  data: Sheet[]
  onChange?: (data: Sheet[]) => void
  showToolbar?: boolean
  showFormulaBar?: boolean
  showSheetTabs?: boolean
  lang?: string
  cellContextMenu?: string[]
  onApiReady: (apiRef: MutableRefObject<WorkbookInstance | null>) => void
}

export default function WorkbookClient({ onApiReady, ...rest }: Props) {
  const ref = useRef<WorkbookInstance | null>(null)
  const callbackRef = useRef(onApiReady)
  callbackRef.current = onApiReady

  useEffect(() => {
    const t = setTimeout(() => {
      if (ref.current) callbackRef.current(ref)
    }, 300)
    return () => clearTimeout(t)
  }, [])

  return <Workbook ref={ref} {...rest} />
}
