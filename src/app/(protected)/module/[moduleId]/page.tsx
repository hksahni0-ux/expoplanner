export const dynamic = "force-dynamic"

import { notFound } from "next/navigation"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import {
  getModuleBySlug, buildDefaultSheet,
  maskProtectedCols, PLATFORM_ACCESS_SLUG, PASSWORD_COL_INDEX,
} from "@/lib/modules"
import { hasPasswordAccess, getPasswordAccessRequest } from "@/lib/password-access"
import SheetWrapper from "@/components/sheet/SheetWrapper"

interface Props {
  params: { moduleId: string }
}

export default async function ModulePage({ params }: Props) {
  const session = await auth()
  if (!session) notFound()

  const modDef = getModuleBySlug(params.moduleId)
  if (!modDef) notFound()

  // Find or create the module record
  let dbModule = await prisma.module.findUnique({
    where: { slug: params.moduleId },
    include: { sheets: { orderBy: { order: "asc" } } },
  })

  if (!dbModule) {
    dbModule = await prisma.module.create({
      data: {
        slug: modDef.slug,
        name: modDef.name,
        order: modDef.order,
        sheets: {
          create: {
            name: "Sheet1",
            order: 0,
            data: [buildDefaultSheet(modDef)],
          },
        },
      },
      include: { sheets: { orderBy: { order: "asc" } } },
    })
  }

  let sheet = dbModule.sheets[0]
  if (!sheet) {
    sheet = await prisma.sheet.create({
      data: {
        moduleId: dbModule.id,
        name: "Sheet1",
        order: 0,
        data: [buildDefaultSheet(modDef)],
      },
    })
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const raw = sheet.data as any

  // Recovery: if stored data has no row-0 cells (headers wiped by FortuneSheet init bug),
  // fall back to defaults so the sheet always opens with correct column headers.
  /* eslint-disable @typescript-eslint/no-explicit-any */
  function hasHeaderRow(sheets: any[]): boolean {
    if (!Array.isArray(sheets) || !sheets.length) return false
    const first = sheets[0]
    if (Array.isArray(first?.celldata) && first.celldata.some((c: any) => c.r === 0 && c.c === 0)) return true
    if (Array.isArray(first?.data) && first.data[0]?.some((c: any) => c !== null && c !== undefined)) return true
    return false
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */

  let initialSheets = (hasHeaderRow(raw)
    ? raw
    : [buildDefaultSheet(modDef)]) as import("@fortune-sheet/core").Sheet[]

  // Also reset the stored data if it was corrupted, so it self-heals on next load
  if (!hasHeaderRow(raw)) {
    prisma.sheet.update({
      where: { id: sheet.id },
      data: { data: [buildDefaultSheet(modDef)] },
    }).catch(() => {}) // fire-and-forget, non-critical
  }

  // Password access logic — only applies to Platform Access module
  const isPlatformAccess = params.moduleId === PLATFORM_ACCESS_SLUG
  const isAdmin = session.user.role === "ADMIN"
  let userHasPasswordAccess = isAdmin // admins always have access
  let accessRequestStatus: string | null = null

  if (isPlatformAccess && !isAdmin) {
    userHasPasswordAccess = await hasPasswordAccess(session.user.id)
    if (!userHasPasswordAccess) {
      // Mask the password column before sending to client
      initialSheets = maskProtectedCols(initialSheets, [PASSWORD_COL_INDEX]) as typeof initialSheets
      // Get the user's current request status for the banner
      const req = await getPasswordAccessRequest(session.user.id)
      accessRequestStatus = req?.status ?? null
    }
  }

  return (
    <SheetWrapper
      moduleSlug={params.moduleId}
      moduleName={modDef.name}
      sheetRecord={{
        id: sheet.id,
        name: sheet.name,
        data: sheet.data,
        updatedAt: sheet.updatedAt.toISOString(),
      }}
      initialSheets={initialSheets}
      isPlatformAccess={isPlatformAccess}
      userHasPasswordAccess={userHasPasswordAccess}
      accessRequestStatus={accessRequestStatus}
      isAdmin={isAdmin}
    />
  )
}
