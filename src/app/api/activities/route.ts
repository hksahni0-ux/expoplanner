import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const activities = await prisma.activity.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      user: { select: { name: true, email: true } },
    },
  })

  return NextResponse.json(activities)
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const body = await req.json()
  const { action, detail } = body as { action: string; detail?: string }

  if (!action) {
    return NextResponse.json({ error: "action is required" }, { status: 400 })
  }

  const activity = await prisma.activity.create({
    data: { userId: session.user.id, action, detail },
  })

  return NextResponse.json(activity, { status: 201 })
}

export async function DELETE(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    await prisma.activity.deleteMany({
      where: { userId: session.user.id },
    })

    return NextResponse.json({ message: "All activities cleared" })
  } catch (error) {
    return NextResponse.json({ error: "Failed to clear activities" }, { status: 500 })
  }
}
