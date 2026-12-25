import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { redirect } from "next/navigation"
import AdminRequestsClient from "@/components/admin/AdminRequestsClient"
import DashboardHeader from "@/components/dashboard/DashboardHeader"
import { ArrowLeft } from "lucide-react"
import Link from "next/link"

export default async function AdminAccessRequestsPage() {
  const session = await auth()
  if (!session || session.user.role !== "ADMIN") redirect("/dashboard")

  const requests = await prisma.passwordAccessRequest.findMany({
    orderBy: { requestedAt: "desc" },
    include: { user: { select: { id: true, name: true, email: true } } },
  })

  return (
    <div className="min-h-screen bg-[#f4f6fb]">
      <DashboardHeader />
      <main className="max-w-4xl mx-auto px-6 py-10">
        <div className="flex items-center gap-3 mb-8">
          <Link
            href="/dashboard"
            className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-[#1B2D5B] transition"
          >
            <ArrowLeft size={15} />
            Dashboard
          </Link>
          <span className="text-gray-300">|</span>
          <h1 className="text-xl font-bold text-[#1B2D5B]">Password Access Requests</h1>
        </div>
        <AdminRequestsClient initialRequests={requests} />
      </main>
    </div>
  )
}
