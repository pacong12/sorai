import { useState } from "react"
import { Link, useNavigate } from "react-router"
import { toast } from "sonner"
import { z } from "zod"
import type { PlanCustom } from "@domain/planner"
import { customsFor } from "@i18n/plan-tasks"
import { DateField } from "@/components/date-field"
import { FormDialog } from "@/components/form-dialog"
import { formValues, SelectField, TextField } from "@/components/form-fields"
import { CardsSkeleton, LoadError } from "@/components/loading"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { Field, FieldDescription, FieldTitle } from "@/components/ui/field"
import { Progress } from "@/components/ui/progress"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { api } from "@/lib/api"
import { locale, m, messageText } from "@/lib/i18n"
import { useApi } from "@/lib/use-api"
import { currencyOptions, dayText, fill, p, usualCurrency } from "./planner-kit"

const listSchema = z.object({ planners: z.array(z.object({ id: z.number(), title: z.string(), eventOn: z.string(), isOwner: z.boolean(), tasks: z.number(), done: z.number() })) })

function NewPlan() {
  const navigate = useNavigate()
  const [customs, setCustoms] = useState<PlanCustom[]>([])
  const create = async (form: HTMLFormElement) => {
    const { title, eventOn, currency } = formValues(form)
    const result = await api("/planners", z.object({ id: z.number() }), { method: "POST", body: { title, eventOn, currency, customs } })
    if (result.ok) navigate(`/planner/${result.data.id}`)
    else toast.error(messageText(result.code))
    return result.ok
  }
  return (
    <FormDialog title={p.newPlan} description={p.intro} submitLabel={p.create} onSave={create} trigger={<Button>{p.newPlan}</Button>}>
      <TextField label={p.planName} name="title" required maxLength={120} autoComplete="off" />
      <DateField label={p.eventOn} name="eventOn" />
      <FieldDescription className="-mt-3">{p.dateLater}</FieldDescription>
      <SelectField label={p.currency} name="currency" options={currencyOptions()} defaultValue={usualCurrency()} />
      <Field>
        <FieldTitle>{p.customs}</FieldTitle>
        <ToggleGroup multiple variant="outline" aria-label={p.customs} value={customs} onValueChange={(next) => setCustoms(next as PlanCustom[])} className="flex-wrap">
          {customsFor(locale).map((custom) => (
            <ToggleGroupItem key={custom} value={custom}>
              {p.customNames[custom]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <FieldDescription>{p.customsHint}</FieldDescription>
      </Field>
    </FormDialog>
  )
}

/** T-122: the wedding plans someone made or helps with. */
export function PlannersScreen() {
  const { data, error, reload } = useApi("/planners", listSchema)
  if (!data) return error ? <LoadError error={error} onRetry={reload} /> : <CardsSkeleton />
  if (data.planners.length === 0)
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyTitle>{p.planner}</EmptyTitle>
          <EmptyDescription>{p.intro}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <NewPlan />
        </EmptyContent>
      </Empty>
    )
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted-foreground">{p.intro}</p>
        <NewPlan />
      </div>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(18rem,100%),1fr))] gap-4">
        {data.planners.map(({ id, title, eventOn, isOwner, tasks, done }) => (
          <li key={id} className="grid">
            <Card>
              <CardHeader>
                <CardTitle className="[overflow-wrap:anywhere]">{title}</CardTitle>
                <CardDescription>{eventOn ? dayText(eventOn) : p.noDate}</CardDescription>
              </CardHeader>
              <CardContent className="mt-auto flex flex-col gap-2">
                {!isOwner && <Badge variant="secondary">{p.helpers}</Badge>}
                <p className="text-sm text-muted-foreground">{fill(p.progress, done, tasks)}</p>
                <Progress value={tasks ? (done / tasks) * 100 : 0} aria-label={p.checklist} />
              </CardContent>
              <CardFooter>
                <Button size="sm" render={<Link to={`/planner/${id}`} aria-label={`${m.manage}: ${title}`} />}>
                  {m.manage}
                </Button>
              </CardFooter>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  )
}
