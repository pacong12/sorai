import { Button } from "@/components/ui/button"
import { m } from "@/lib/i18n"

/** Shown when a screen fails to load, e.g. its file is gone after a new deploy; reloading fetches the current one. */
export function ScreenError() {
  return (
    <div role="alert" className="flex min-h-svh flex-col items-center justify-center gap-4 p-6 text-center">
      <p>{m.codes.unexpected}</p>
      <Button onClick={() => window.location.reload()}>{m.retry}</Button>
    </div>
  )
}
