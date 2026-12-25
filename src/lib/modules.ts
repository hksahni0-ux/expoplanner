export interface ModuleDef {
  id: string
  slug: string
  name: string
  description: string
  icon: string
  color: string
  order: number
  headers: string[]
  colWidths: number[]
  /** Column indices that require explicit admin-granted access to view/edit */
  protectedCols?: number[]
}

export const MODULES: ModuleDef[] = [
  {
    id: "platform-access",
    slug: "platform-access",
    name: "Platform Access",
    description: "Manage platform credentials — password column is admin-protected",
    icon: "Users",
    color: "#2E7AF0",
    order: 1,
    headers: ["Platform Name", "URL", "User ID", "Password"],
    colWidths: [220, 260, 180, 180],
    protectedCols: [3], // Password column
  },
  {
    id: "expo-dates",
    slug: "expo-dates",
    name: "Expo Schedule",
    description: "Track event dates, venues, setup and teardown windows",
    icon: "Calendar",
    color: "#34C759",
    order: 2,
    headers: [
      "Event Name", "Start Date", "End Date", "Venue Name",
      "City", "Country", "Hall / Pavilion", "Setup Date",
      "Teardown Date", "Capacity", "Status", "Notes",
    ],
    colWidths: [200, 120, 120, 200, 130, 100, 130, 120, 120, 100, 100, 200],
  },
  {
    id: "expo-plan",
    slug: "expo-plan",
    name: "Expo Plan",
    description: "Work breakdown — tasks, owners, milestones and budget",
    icon: "ClipboardList",
    color: "#FF9500",
    order: 3,
    headers: [
      "Task ID", "Phase", "Task Name", "Owner", "Start Date",
      "Due Date", "Status", "Priority", "Dependencies",
      "% Complete", "Budget", "Actual Cost", "Notes",
    ],
    colWidths: [80, 120, 220, 140, 110, 110, 100, 90, 130, 100, 100, 110, 200],
  },
  {
    id: "event-listing",
    slug: "event-listing",
    name: "Expo Listing",
    description: "Marketing and directory listing schedule",
    icon: "List",
    color: "#AF52DE",
    order: 4,
    headers: [
      "Exhibition Name", "Listing Platform", "Submission Date",
      "Go-Live Date", "Category", "Keywords", "Listing URL",
      "Status", "Contact", "Cost", "Notes",
    ],
    colWidths: [200, 160, 130, 130, 130, 160, 200, 100, 160, 100, 200],
  },
  {
    id: "partners-suppliers",
    slug: "partners-suppliers",
    name: "Expo Partners",
    description: "Vendors, sponsors and partner contracts",
    icon: "Handshake",
    color: "#FF3B30",
    order: 5,
    headers: [
      "Company Name", "Type", "Contact Person", "Email", "Phone",
      "Service / Product", "Contract Status", "Contract Value",
      "Payment Terms", "SLA", "Notes", "Rating",
    ],
    colWidths: [200, 120, 160, 200, 130, 160, 130, 130, 130, 100, 200, 80],
  },
]

export const PLATFORM_ACCESS_SLUG = "platform-access"
export const PASSWORD_COL_INDEX = 3

export function getModuleBySlug(slug: string): ModuleDef | undefined {
  return MODULES.find((m) => m.slug === slug)
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function sheetToCelldata(sheet: any): any[] {
  if (Array.isArray(sheet.celldata) && sheet.celldata.length > 0) return sheet.celldata
  if (!Array.isArray(sheet.data)) return []
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const out: { r: number; c: number; v: unknown }[] = []
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  sheet.data.forEach((row: any[], r: number) => {
    if (!Array.isArray(row)) return
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    row.forEach((cell: any, c: number) => {
      if (cell !== null && cell !== undefined) out.push({ r, c, v: cell })
    })
  })
  return out
}

/** Replace protected column values in celldata with a lock placeholder */
export function maskProtectedCols(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  sheets: any[],
  colIndices: number[]
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
): any[] {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return sheets.map((sheet: any) => {
    const celldata = sheetToCelldata(sheet)
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { data: _removed, ...rest } = sheet
    return {
      ...rest,
      celldata: celldata.map(
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (cell: any) => {
          if (colIndices.includes(cell.c) && cell.r > 0) {
            return {
              ...cell,
              v: {
                v: "🔒 Request Access",
                m: "🔒 Request Access",
                ct: { fa: "@", t: "s" },
                bg: "#FFF3CD",
                fc: "#856404",
              },
            }
          }
          return cell
        }
      ),
    }
  })
}

/** Overwrite protected column values in newSheets with the values from savedSheets */
export function preserveProtectedCols(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  newSheets: any[],
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  savedSheets: any[],
  colIndices: number[]
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
): any[] {
  if (!savedSheets?.length) return newSheets

  // Build lookup: { sheetName -> { `r,c` -> celldata entry } }
  const savedLookup = new Map<string, Map<string, unknown>>()
  for (const sheet of savedSheets) {
    const cellMap = new Map<string, unknown>()
    for (const cell of sheet.celldata ?? []) {
      if (colIndices.includes(cell.c)) {
        cellMap.set(`${cell.r},${cell.c}`, cell)
      }
    }
    savedLookup.set(sheet.name ?? sheet.id, cellMap)
  }

  return newSheets.map((sheet) => {
    const cellMap = savedLookup.get(sheet.name ?? sheet.id)
    if (!cellMap) return sheet

    // Remove any incoming protected-col cells (user shouldn't overwrite them)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const filtered = (sheet.celldata ?? []).filter(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (cell: any) => !(colIndices.includes(cell.c) && cell.r > 0)
    )
    // Re-inject the original saved values
    const preserved = Array.from(cellMap.values())

    return { ...sheet, celldata: [...filtered, ...preserved] }
  })
}

export function buildDefaultCellData(headers: string[]): object[] {
  return headers.map((text, colIndex) => ({
    r: 0,
    c: colIndex,
    v: {
      v: text,
      m: text,
      ct: { fa: "@", t: "s" },
      bl: 1,
      bg: "#1B2D5B",
      fc: "#FFFFFF",
    },
  }))
}

export function buildDefaultConfig(colWidths: number[]): object {
  const columnlen: Record<string, number> = {}
  colWidths.forEach((w, i) => { columnlen[String(i)] = w })
  return {
    columnlen,
    rowlen: { "0": 40 },
    merge: {},
    borderInfo: [],
  }
}

export function buildDefaultSheet(mod: ModuleDef): object {
  return {
    name: "Sheet1",
    status: 1,
    order: 0,
    hide: 0,
    row: 100,
    column: mod.headers.length,
    celldata: buildDefaultCellData(mod.headers),
    config: buildDefaultConfig(mod.colWidths),
    defaultRowHeight: 25,
    defaultColWidth: 120,
  }
}
