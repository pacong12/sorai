import { useState, type FormEvent } from "react"
import { z } from "zod"
import { CheckboxField, SelectField, TextField, type Option } from "@/components/form-fields"
import { CardsSkeleton, LoadError } from "@/components/loading"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { FieldDescription, FieldGroup, FieldLegend, FieldSet } from "@/components/ui/field"
import { COUNTRY_OPTIONS } from "@/lib/country-options"
import { locale, m } from "@/lib/i18n"
import { useApi, useChange } from "@/lib/use-api"

const contactSchema = z.object({ wantsNews: z.boolean(), whatsapp: z.string().nullable(), birthday: z.string().nullable(), country: z.string() })
type Contact = z.infer<typeof contactSchema>

const two = (value: number) => String(value).padStart(2, "0")
const monthName = new Intl.DateTimeFormat(locale, { month: "long", timeZone: "UTC" })
const NONE: Option = ["", "-"]
const MONTHS: Option[] = [NONE, ...Array.from({ length: 12 }, (_, index): Option => [two(index + 1), monthName.format(Date.UTC(2024, index, 1))])]
const DAYS: Option[] = [NONE, ...Array.from({ length: 31 }, (_, index): Option => [two(index + 1), String(index + 1)])]

function ContactForm({ contact, reload }: { contact: Contact; reload: () => Promise<void> }) {
  const { busy, send } = useChange(reload)
  const [wantsWhatsapp, setWantsWhatsapp] = useState(contact.whatsapp !== null)
  const [month = "", day = ""] = contact.birthday?.split("-") ?? []
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const text = (name: string) => String(form.get(name) ?? "")
    const [birthMonth, birthDay] = [text("month"), text("day")]
    await send("/account/contact", {
      method: "PUT",
      body: {
        wantsNews: form.has("wantsNews"),
        wantsWhatsapp,
        whatsapp: text("whatsapp"),
        country: text("country") || contact.country,
        // Half a date is refused, so it does not disappear without a word.
        birthday: birthMonth || birthDay ? `${birthMonth}-${birthDay}` : "",
      },
    })
  }
  return (
    <form onSubmit={(event) => void submit(event)}>
      <FieldGroup>
        <CheckboxField label={m.newsChoice} name="wantsNews" defaultChecked={contact.wantsNews} />
        <CheckboxField label={m.whatsappChoice} checked={wantsWhatsapp} onCheckedChange={setWantsWhatsapp} />
        {wantsWhatsapp && (
          <>
            <SelectField label={m.phoneCountry} name="country" options={COUNTRY_OPTIONS} defaultValue={contact.country} />
            <TextField label={m.whatsappNumber} name="whatsapp" type="tel" autoComplete="tel" maxLength={30} dir="ltr" required defaultValue={contact.whatsapp ? `+${contact.whatsapp}` : ""} />
          </>
        )}
        <FieldSet>
          <FieldLegend variant="label">{m.birthday}</FieldLegend>
          <FieldDescription>{m.birthdayHint}</FieldDescription>
          <div className="grid grid-cols-2 gap-4">
            <SelectField label={m.birthdayDay} name="day" options={DAYS} defaultValue={day} />
            <SelectField label={m.birthdayMonth} name="month" options={MONTHS} defaultValue={month} />
          </div>
        </FieldSet>
        <Button type="submit" className="self-start" disabled={busy}>
          {m.save}
        </Button>
      </FieldGroup>
    </form>
  )
}

/** T-089: what we may write to someone about, and how. Everything starts off. */
export function ContactCard() {
  const { data, error, reload } = useApi("/account/contact", contactSchema)
  return (
    <Card>
      <CardHeader>
        <CardTitle>{m.keepInTouch}</CardTitle>
        <CardDescription>{m.keepInTouchIntro}</CardDescription>
      </CardHeader>
      <CardContent>{data ? <ContactForm contact={data} reload={reload} /> : error ? <LoadError error={error} onRetry={reload} /> : <CardsSkeleton count={1} />}</CardContent>
    </Card>
  )
}
