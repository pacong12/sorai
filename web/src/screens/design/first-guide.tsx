import { useState } from "react"
import { Button } from "@/components/ui/button"
import { m } from "@/lib/i18n"
import { t } from "./texts"

const SEEN = "wrenletters-design-guide"
// Without storage it would come back every time, which is worse than not at all.
function wasSeen(): boolean {
  try {
    return localStorage.getItem(SEEN) !== null
  } catch {
    return true
  }
}

/** Three short steps the first time somebody opens the editor. The canvas stays usable meanwhile. */
export function FirstGuide() {
  const [step, setStep] = useState(() => (wasSeen() ? null : 0))
  if (step === null) return null
  const steps = [t.guide.start, t.guide.change, t.guide.finish]
  const isLast = step === steps.length - 1
  const close = () => {
    setStep(null)
    try {
      localStorage.setItem(SEEN, "1")
    } catch {
      // Closed for now.
    }
  }
  return (
    <section aria-label={t.title} className="absolute start-3 bottom-3 z-10 flex w-72 max-w-[calc(100%-1.5rem)] flex-col gap-3 rounded-xl border bg-background p-4 shadow-lg">
      <p aria-live="polite" className="text-sm">{steps[step]}</p>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground tabular-nums">{step + 1}/{steps.length}</span>
        <div className="flex gap-1">
          {!isLast && <Button size="sm" variant="ghost" onClick={close}>{t.guide.skip}</Button>}
          <Button size="sm" onClick={isLast ? close : () => setStep(step + 1)}>{isLast ? t.guide.close : m.next}</Button>
        </div>
      </div>
    </section>
  )
}
