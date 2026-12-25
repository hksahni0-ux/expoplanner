import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { NextResponse } from "next/server"

/** PUT — admin approves or denies a request */
export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (session.user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const body = await request.json()
  const { action } = body // "approve" | "deny"

  if (action !== "approve" && action !== "deny") {
    return NextResponse.json({ error: "action must be 'approve' or 'deny'" }, { status: 400 })
  }

  const updated = await prisma.passwordAccessRequest.update({
    where: { id: params.id },
    data: {
      status: action === "approve" ? "APPROVED" : "DENIED",
      reviewedAt: new Date(),
      reviewedBy: session.user.id,
    },
  })
  return NextResponse.json(updated)
}
