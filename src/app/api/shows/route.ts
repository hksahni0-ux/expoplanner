import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"

export async function GET() {
  try {
    const session = await auth()
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const shows = await prisma.show.findMany({ orderBy: { date: "asc" } })
    return NextResponse.json(shows)
  } catch (err) {
    console.error("[GET /api/shows]", err)
    return NextResponse.json({ error: "Failed to fetch shows." }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const body = await req.json()
    const { name, location, date, completionPercent } = body as {
      name: string
      location: string
      date: string
      completionPercent: number
    }

    if (!name?.trim() || !location?.trim() || !date) {
      return NextResponse.json({ error: "Name, location and date are required." }, { status: 400 })
    }

    const show = await prisma.show.create({
      data: {
        name: name.trim(),
        location: location.trim(),
        date: new Date(date),
        completionPercent: Math.min(100, Math.max(0, completionPercent ?? 0)),
        createdBy: session.user.id,
      },
    })

    return NextResponse.json(show, { status: 201 })
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    console.error("[POST /api/shows]", msg)
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
