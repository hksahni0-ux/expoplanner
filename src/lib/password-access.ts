import { prisma } from "./db"

/** Returns true if the user has an APPROVED password access request */
export async function hasPasswordAccess(userId: string): Promise<boolean> {
  const req = await prisma.passwordAccessRequest.findFirst({
    where: { userId, status: "APPROVED" },
  })
  return !!req
}

/** Returns the user's latest request (or null if none exists) */
export async function getPasswordAccessRequest(userId: string) {
  return prisma.passwordAccessRequest.findFirst({
    where: { userId },
    orderBy: { requestedAt: "desc" },
  })
}

/** Count pending requests (for admin badge) */
export async function countPendingRequests(): Promise<number> {
  return prisma.passwordAccessRequest.count({ where: { status: "PENDING" } })
}
