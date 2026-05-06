import type { Metadata } from "next"
import "./globals.css"
import { Providers } from "@/components/layout/Providers"

export const metadata: Metadata = {
  title: "JobPilot AI",
  description: "Your personal job automation platform",
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
