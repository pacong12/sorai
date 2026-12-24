import { useEffect, type ReactNode } from "react"
import { useNavigate } from "react-router"
import { z } from "zod"
import { ModeToggle } from "@/components/mode-toggle"
import { api } from "@/lib/api"
import { brandName } from "@/lib/brand"
import { useServerMessage } from "@/lib/use-server-message"

/** login-03 frame: muted background, brand above a centred card. A signed-in visitor goes straight to the dashboard. */
export function AuthLayout({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  useServerMessage()
  useEffect(() => {
    void api("/session", z.unknown(), { keepOn401: true }).then((result) => {
      if (result.ok) navigate("/", { replace: true })
    })
  }, [navigate])
  return (
    <div className="relative flex min-h-svh flex-col items-center justify-center gap-6 bg-muted p-6 md:p-10">
      <div className="absolute top-4 right-4">
        <ModeToggle />
      </div>
      <div className="flex w-full max-w-sm min-w-0 flex-col gap-6">
        <a href="/" className="self-center text-lg font-semibold">
          {brandName}
        </a>
        {children}
      </div>
    </div>
  )
}
