import type { Metadata } from "next"
import Providers from "@/components/ui/Providers"
import "./globals.css"

export const metadata: Metadata = {
  title: "Expo Planner",
  description: "B2B Exhibition Planning Platform",
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
