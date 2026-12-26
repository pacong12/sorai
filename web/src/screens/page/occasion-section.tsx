import { useRef, type FormEvent } from "react"
import { contentOf, DETAIL_SPECS, partOfDetail, type DetailKey, type HideablePart } from "@domain/occasion-content"
import { formValues, TextAreaField, TextField } from "@/components/form-fields"
import { DateField } from "@/components/date-field"
import { Button } from "@/components/ui/button"
import { FieldGroup } from "@/components/ui/field"
import { m } from "@/lib/i18n"
import { useChange } from "@/lib/use-api"
import { useStepForm } from "@/lib/use-step-save"
import { Section, usePage } from "./page-kit"

const EXAMPLES: Partial<Record<DetailKey, string>> = { agenda: m.agendaExample, bring: m.bringExample, zodiac: m.zodiacExample }

function DetailField({ name, value }: { name: DetailKey; value: string }) {
  const { type, max } = DETAIL_SPECS[name]
  const common = { label: m.details[name], name, defaultValue: value }
  switch (type) {
    case "lines":
      return <TextAreaField {...common} maxLength={max} rows={3} placeholder={EXAMPLES[name]} />
    case "number":
      return <TextField {...common} type="number" inputMode="numeric" min={1} max={max} />
    case "date":
      return <DateField {...common} />
    case "phone":
      return <TextField {...common} type="tel" inputMode="tel" maxLength={max} placeholder="0812…" />
    case "text":
      return <TextField {...common} maxLength={max} placeholder={EXAMPLES[name]} />
  }
}

/** The facts only this occasion asks for; occasions without any show nothing here. */
export function OccasionSection({ part }: { part?: HideablePart }) {
  const { data, reload, base } = usePage()
  const { busy, send } = useChange(reload)
  const { occasion, details, hiddenParts } = data.page
  const form = useRef<HTMLFormElement>(null)
  // What belongs to a switched-off part is not on screen but must survive the save.
  const save = (element: HTMLFormElement) => send(`${base}/occasion-details`, { method: "PUT", body: { ...details, ...formValues(element) } })
  const inSteps = useStepForm(form, save)
  const names = contentOf(occasion).details.filter((name) => (part ? partOfDetail(name) === part : !hiddenParts.includes(partOfDetail(name))))
  if (names.length === 0) return null
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void save(event.currentTarget)
  }
  return (
    <Section title={m.detailsTitle} description={!part && m.detailsIntro}>
      <form ref={form} onSubmit={submit}>
        <FieldGroup>
          {names.map((name) => (
            <DetailField key={name} name={name} value={details[name] ?? ""} />
          ))}
          {!inSteps && (
            <Button type="submit" disabled={busy} className="self-start">
              {m.save}
            </Button>
          )}
        </FieldGroup>
      </form>
    </Section>
  )
}
