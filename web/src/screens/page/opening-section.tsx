import type { FormEvent } from "react"
import { DEFAULT_TIMEZONE } from "@domain/timezones"
import { formValues, SelectField, TextField } from "@/components/form-fields"
import { Button } from "@/components/ui/button"
import { m } from "@/lib/i18n"
import { TIMEZONE_GROUPS } from "@/lib/timezone-options"
import { useChange } from "@/lib/use-api"
import { Section, usePage } from "./page-kit"

/** T-092: the card can be sent early and opens by itself, on the recipient's clock. */
export function OpeningSection() {
  const { data, reload, base } = usePage()
  const { busy, send } = useChange(reload)
  const { opensAt, opensZone } = data.page
  const zone = opensZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone ?? DEFAULT_TIMEZONE
  const save = (body: { opensAt: string | null; timezone: string }) => void send(`${base}/opening`, { method: "PUT", body })
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const { opensAt: at = "", timezone = zone } = formValues(event.currentTarget)
    save({ opensAt: at, timezone })
  }
  return (
    <Section title={m.openingTitle} description={m.openingIntro}>
      {/* A new time from the server fills the fields again. */}
      <form key={`${opensAt}${opensZone}`} onSubmit={submit} className="flex flex-col gap-4">
        <TextField label={m.opensAt} name="opensAt" type="datetime-local" required defaultValue={opensAt ?? ""} />
        <SelectField label={m.recipientZone} name="timezone" defaultValue={zone} groups={TIMEZONE_GROUPS} />
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={busy}>
            {m.save}
          </Button>
          {opensAt && (
            <Button type="button" variant="outline" disabled={busy} onClick={() => save({ opensAt: null, timezone: zone })}>
              {m.openRightAway}
            </Button>
          )}
        </div>
      </form>
    </Section>
  )
}
