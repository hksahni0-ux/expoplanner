import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { getModuleBySlug, buildDefaultSheet } from "@/lib/modules"
import { NextResponse } from "next/server"

export async function GET(request: Request) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const moduleSlug = searchParams.get("moduleSlug")
  if (!moduleSlug) return NextResponse.json({ error: "moduleSlug required" }, { status: 400 })

  const dbModule = await prisma.module.findUnique({
    where: { slug: moduleSlug },
    include: { sheets: { orderBy: { order: "asc" } } },
  })

  if (!dbModule) return NextResponse.json({ error: "Module not found" }, { status: 404 })
  return NextResponse.json(dbModule)
}

export async function POST(request: Request) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const body = await request.json()
  const { moduleId, name, order, moduleSlug } = body

  const modDef = moduleSlug ? getModuleBySlug(moduleSlug) : null
  const defaultSheet = modDef ? buildDefaultSheet(modDef) : {}

  const sheet = await prisma.sheet.create({
    data: {
      moduleId,
      name: name ?? `Sheet${order + 1}`,
      order: order ?? 0,
      data: body.data ?? [defaultSheet],
    },
  })
  return NextResponse.json(sheet, { status: 201 })
}
