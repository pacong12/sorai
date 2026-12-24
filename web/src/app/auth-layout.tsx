import { useEffect, type ReactNode } from "react"
import { useNavigate } from "react-router"
import { z } from "zod"
import birthday from "@/assets/art/birthday.svg"
import eid from "@/assets/art/eid_fitr.svg"
import graduation from "@/assets/art/graduation.svg"
import lunar from "@/assets/art/lunar_new_year.svg"
import thanks from "@/assets/art/thank_you.svg"
import wedding from "@/assets/art/wedding.svg"
import { ModeToggle } from "@/components/mode-toggle"
import { api } from "@/lib/api"
import { brandName, brandTagline } from "@/lib/brand"
import { useServerMessage } from "@/lib/use-server-message"

const ART = [wedding, eid, birthday, lunar, graduation, thanks]

/** Form on one side, the landing page drawings on the other. A signed-in visitor goes straight to the dashboard. */
export function AuthLayout({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  useServerMessage()
  useEffect(() => {
    void api("/session", z.unknown(), { keepOn401: true }).then((result) => {
      if (result.ok) navigate("/", { replace: true })
    })
  }, [navigate])
  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <main className="flex flex-col px-5 py-4">
        <div className="flex items-center justify-between">
          <a href="/" className="flex min-h-11 items-center gap-2 font-display text-2xl font-extrabold tracking-tight">
            <img src="/favicon.svg" alt="" className="size-8" />
            {brandName}
          </a>
          <ModeToggle />
        </div>
        <div className="mx-auto flex w-full max-w-sm min-w-0 flex-1 flex-col justify-center gap-8 py-10">{children}</div>
      </main>
      <aside aria-hidden="true" className="hidden flex-col justify-center gap-10 bg-festive p-12 text-festive-foreground lg:flex">
        <p className="mx-auto w-full max-w-lg font-display text-5xl leading-[1.05] font-extrabold tracking-tight text-balance">{brandTagline}</p>
        <div className="mx-auto grid w-full max-w-lg grid-cols-2 gap-4">
          {ART.map((src) => (
            <img key={src} src={src} alt="" className="w-full rounded-2xl" />
          ))}
        </div>
      </aside>
    </div>
  )
}
