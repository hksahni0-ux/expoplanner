import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { NextResponse } from "next/server"

/** GET — admin only: list all requests with user info */
export async function GET() {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (session.user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const requests = await prisma.passwordAccessRequest.findMany({
    orderBy: { requestedAt: "desc" },
    include: { user: { select: { id: true, name: true, email: true } } },
  })
  return NextResponse.json(requests)
}

/** POST — authenticated user submits a new access request */
export async function POST() {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const userId = session.user.id

  // Don't allow duplicate pending requests
  const existing = await prisma.passwordAccessRequest.findFirst({
    where: { userId, status: "PENDING" },
  })
  if (existing) {
    return NextResponse.json({ error: "Request already pending" }, { status: 409 })
  }

  const req = await prisma.passwordAccessRequest.create({
    data: { userId },
  })
  return NextResponse.json(req, { status: 201 })
}
