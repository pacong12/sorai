import { useNavigate } from "react-router"
import { useConfirm } from "@/components/confirm"
import { CopyLinkButton } from "@/components/copy-button"
import { DateField } from "@/components/date-field"
import { CheckboxField, formValues, SelectField, TextField } from "@/components/form-fields"
import { Button } from "@/components/ui/button"
import { FieldGroup } from "@/components/ui/field"
import { m } from "@/lib/i18n"
import { useChange } from "@/lib/use-api"
import { Row, Rows, Section } from "../page/page-kit"
import { currencyOptions, p, usePlan } from "./planner-kit"

/** Who helps, and the link that lets them in; someone who helps can only leave. */
export function PeopleTab() {
  const { plan, base, reload } = usePlan()
  const { busy, send } = useChange(reload)
  const confirm = useConfirm()
  const navigate = useNavigate()
  const { joinToken } = plan.planner
  if (!plan.isOwner) {
    const leave = async () => {
      const done = await send(`${base}/helpers/me`, { method: "DELETE" })
      if (done) navigate("/planner", { replace: true })
      return done
    }
    return (
      <Section title={p.leave}>
        <Button variant="outline" className="self-start" onClick={() => confirm({ title: `${p.leave}: ${plan.planner.title}`, action: p.leave, onConfirm: leave })}>
          {p.leave}
        </Button>
      </Section>
    )
  }
  const link = joinToken && `${window.location.origin}/app/planner/join/${joinToken}`
  const makeLink = () => send(`${base}/link`)
  return (
    <Section title={p.people} description={p.helpersIntro}>
      {link && (
        <p className="rounded-md bg-muted p-3 text-sm [overflow-wrap:anywhere]">
          <bdi dir="ltr">{link}</bdi>
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {link && <CopyLinkButton value={link} />}
        <Button size="sm" variant={link ? "ghost" : "default"} disabled={busy} onClick={() => void makeLink()}>
          {link ? p.newLink : p.makeLink}
        </Button>
        {link && (
          <Button size="sm" variant="ghost" disabled={busy} onClick={() => void send(`${base}/link`, { method: "DELETE" })}>
            {p.closeLink}
          </Button>
        )}
      </div>
      {plan.helpers.length > 0 && (
        <Rows>
          {plan.helpers.map(({ userId, name, email, seesMoney }) => (
            <Row
              key={userId}
              title={name}
              detail={email}
              actions={
                <>
                  <CheckboxField label={p.seesMoney} className="w-auto" checked={seesMoney} disabled={busy} onCheckedChange={(next) => void send(`${base}/helpers/${userId}`, { method: "PUT", body: { seesMoney: next } })} />
                  <Button size="sm" variant="ghost" disabled={busy} onClick={() => confirm({ title: m.removeMemberTitle(name), action: m.removeMember, onConfirm: () => send(`${base}/helpers/${userId}`, { method: "DELETE" }) })}>
                    {m.removeMember}
                  </Button>
                </>
              }
            />
          ))}
        </Rows>
      )}
    </Section>
  )
}

const NONE = "0"

export function SettingsTab() {
  const { plan, base, reload } = usePlan()
  const { busy, send } = useChange(reload)
  const confirm = useConfirm()
  const navigate = useNavigate()
  const { title, eventOn, currency, budget, pageId, remind } = plan.planner
  const save = (form: HTMLFormElement) => {
    const values = formValues(form)
    return send(base, { method: "PUT", body: { title: values.title, eventOn: values.eventOn, currency: values.currency, budget, pageId: Number(values.pageId) || null, remind: values.remind === "on" } })
  }
  const remove = async () => {
    const done = await send(base, { method: "DELETE" })
    if (done) navigate("/planner", { replace: true })
    return done
  }
  return (
    <>
      <Section title={p.settings}>
        <form
          className="flex flex-col gap-6"
          onSubmit={(event) => {
            event.preventDefault()
            void save(event.currentTarget)
          }}
        >
          <FieldGroup>
            <TextField label={p.planName} name="title" required maxLength={120} defaultValue={title} autoComplete="off" />
            <DateField label={p.eventOn} name="eventOn" defaultValue={eventOn} />
            <SelectField label={p.currency} name="currency" options={currencyOptions()} defaultValue={currency} />
            <SelectField label={p.connect} name="pageId" options={[[NONE, p.none], ...plan.weddings.map((page) => [String(page.id), `${page.title} (/u/${page.slug})`] as const)]} defaultValue={String(pageId ?? NONE)} />
            <CheckboxField label={p.remind} name="remind" defaultChecked={remind} />
          </FieldGroup>
          <Button type="submit" className="self-start" disabled={busy}>
            {m.save}
          </Button>
        </form>
      </Section>
      <Section title={p.deletePlan}>
        <Button variant="destructive" className="self-start" onClick={() => confirm({ title: m.deleteTitle(title), description: m.deleteIntro, action: p.deletePlan, onConfirm: remove })}>
          {p.deletePlan}
        </Button>
      </Section>
    </>
  )
}
