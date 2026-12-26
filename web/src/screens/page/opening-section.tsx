import type { FormEvent } from "react"
import { DEFAULT_TIMEZONE } from "@domain/timezones"
import { FieldDescription } from "@/components/ui/field"
import { DateField } from "@/components/date-field"
import { formValues, SelectField, TextField } from "@/components/form-fields"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { formatDay, m } from "@/lib/i18n"
import { TIMEZONE_GROUPS } from "@/lib/timezone-options"
import { useChange } from "@/lib/use-api"
import { Section, usePage } from "./page-kit"

/** T-092: the card can be sent early and opens by itself, on the recipient's clock. */
export function OpeningSection() {
  const { data, reload, base } = usePage()
  const { busy, send } = useChange(reload)
  const { opensAt, opensZone, sendTo, mailedAt } = data.page
  const zone = opensZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone ?? DEFAULT_TIMEZONE
  const save = (body: { opensAt: string | null; timezone: string; sendTo?: string }) => void send(`${base}/opening`, { method: "PUT", body })
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const { opensAt: at = "", timezone = zone, sendTo: to = "" } = formValues(event.currentTarget)
    save({ opensAt: at, timezone, sendTo: to })
  }
  return (
    <Section title={m.openingTitle} description={m.openingIntro}>
      {/* A new time from the server fills the fields again. */}
      <form key={`${opensAt}${opensZone}${sendTo}`} onSubmit={submit} className="flex flex-col gap-4">
        <DateField withTime label={m.opensAt} name="opensAt" required defaultValue={opensAt ?? ""} />
        <SelectField label={m.recipientZone} name="timezone" defaultValue={zone} groups={TIMEZONE_GROUPS} />
        <div className="flex flex-col gap-2">
          <TextField label={m.sendCardTo} name="sendTo" type="email" maxLength={254} dir="ltr" autoComplete="off" defaultValue={sendTo ?? ""} />
          <FieldDescription>{m.sendCardHint}</FieldDescription>
        </div>
        {data.mailState === "sent" && mailedAt && (
          <Alert>
            <AlertDescription>{m.cardMailSent(formatDay(mailedAt))}</AlertDescription>
          </Alert>
        )}
        {data.mailState === "failed" && (
          <Alert variant="destructive">
            <AlertDescription>{m.cardMailFailed}</AlertDescription>
          </Alert>
        )}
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
