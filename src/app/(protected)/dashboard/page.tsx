import { auth } from "@/lib/auth"
import { countPendingRequests } from "@/lib/password-access"
import DashboardHeader from "@/components/dashboard/DashboardHeader"
import DashboardTopBar from "@/components/dashboard/DashboardTopBar"
import ShowCarousel from "@/components/dashboard/ShowCarousel"

export default async function DashboardPage() {
  const session = await auth()
  const isAdmin = session?.user?.role === "ADMIN"
  const pendingCount = isAdmin ? await countPendingRequests() : 0

  return (
    <div className="bg-[#f4f6fb]">
      <DashboardHeader
        isAdmin={isAdmin}
        pendingRequestCount={pendingCount}
      />
      <DashboardTopBar userName={session?.user?.name} />
      <ShowCarousel />
    </div>
  )
}
