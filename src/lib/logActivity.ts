import { prisma } from "./db"

export async function logActivity(userId: string, action: string, detail?: string) {
  try {
    await prisma.activity.create({ data: { userId, action, detail } })
  } catch {
    // fire-and-forget — never throw
  }
}
