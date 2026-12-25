import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { preserveProtectedCols, PASSWORD_COL_INDEX } from "@/lib/modules"
import { hasPasswordAccess } from "@/lib/password-access"
import { NextResponse } from "next/server"

/**
 * FortuneSheet's onChange returns sheets in `data` (2D array) format instead of sparse
 * `celldata`. Normalize everything to celldata before storing so our masking / header
 * recovery logic always has a consistent format to work with.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function normalizeToCelldata(sheets: any[]): any[] {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return sheets.map((sheet: any) => {
    const hasCelldata = Array.isArray(sheet.celldata) && sheet.celldata.length > 0
    if (hasCelldata) return sheet

    const data2D = sheet.data
    if (!Array.isArray(data2D) || !data2D.length) return sheet

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const celldata: { r: number; c: number; v: unknown }[] = []
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    data2D.forEach((row: any[], r: number) => {
      if (!Array.isArray(row)) return
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      row.forEach((cell: any, c: number) => {
        if (cell !== null && cell !== undefined) {
          celldata.push({ r, c, v: cell })
        }
      })
    })

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { data: _removed, ...rest } = sheet
    return { ...rest, celldata }
  })
}

export async function GET(
  _request: Request,
  { params }: { params: { sheetId: string } }
) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const sheet = await prisma.sheet.findUnique({ where: { id: params.sheetId } })
  if (!sheet) return NextResponse.json({ error: "Not found" }, { status: 404 })
  return NextResponse.json(sheet)
}

export async function PUT(
  request: Request,
  { params }: { params: { sheetId: string } }
) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const body = await request.json()
  let incoming = normalizeToCelldata(body.sheets)

  // Check if this sheet belongs to platform-access — if so, protect the password column
  const sheet = await prisma.sheet.findUnique({
    where: { id: params.sheetId },
    include: { module: true },
  })
  if (!sheet) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const isPlatformAccess = sheet.module.slug === "platform-access"
  const isAdmin = session.user.role === "ADMIN"

  if (isPlatformAccess && !isAdmin) {
    const canSeePasswords = await hasPasswordAccess(session.user.id)
    if (!canSeePasswords) {
      // Merge: keep saved password column values, discard whatever user sent for col 3
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const saved = sheet.data as any[]
      incoming = preserveProtectedCols(incoming, saved, [PASSWORD_COL_INDEX])
    }
  }

  const updated = await prisma.sheet.update({
    where: { id: params.sheetId },
    data: { data: incoming },
  })
  return NextResponse.json({ ok: true, updatedAt: updated.updatedAt })
}

export async function DELETE(
  _request: Request,
  { params }: { params: { sheetId: string } }
) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  await prisma.sheet.delete({ where: { id: params.sheetId } })
  return NextResponse.json({ ok: true })
}
