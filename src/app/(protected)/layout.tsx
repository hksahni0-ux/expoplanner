import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import SideRail from "@/components/layout/SideRail"
import { SideRailProvider } from "@/contexts/SideRailContext"

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await auth()
  if (!session) redirect("/login")

  return (
    <SideRailProvider>
      <div className="flex h-screen overflow-hidden">
        <SideRail />
        <div className="flex-1 min-w-0 overflow-y-auto">
          {children}
        </div>
      </div>
    </SideRailProvider>
  )
}
