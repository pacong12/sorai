import { useState } from "react"
import { CUSTOM_TASKS, type PlanCustom } from "@domain/planner"
import { customsFor } from "@i18n/plan-tasks"
import { deletion, useConfirm } from "@/components/confirm"
import { RowMenu } from "@/components/data-list"
import { DateField } from "@/components/date-field"
import { FormDialog } from "@/components/form-dialog"
import { formValues, SelectField, TextAreaField, TextField } from "@/components/form-fields"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { DropdownMenuItem } from "@/components/ui/dropdown-menu"
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item"
import { Label } from "@/components/ui/label"
import { locale, m } from "@/lib/i18n"
import { useChange } from "@/lib/use-api"
import { Hint, Rows, Section } from "../page/page-kit"
import { dayText, fill, p, type PlanTask, today, usePlan } from "./planner-kit"

function TaskDialog({ task, onClose }: { task?: PlanTask; onClose?: () => void }) {
  const { base, reload } = usePlan()
  const { send } = useChange(reload)
  const save = (form: HTMLFormElement) => {
    const { title = "", note = "", dueOn = "" } = formValues(form)
    return send(task ? `${base}/tasks/${task.id}` : `${base}/tasks`, { method: task ? "PUT" : "POST", body: { title, note, dueOn } })
  }
  return (
    <FormDialog title={task ? p.editTask : p.addTask} submitLabel={m.save} onSave={save} {...(onClose ? { onClose } : { trigger: <Button>{p.addTask}</Button> })}>
      <TextField label={p.task} name="title" required maxLength={120} defaultValue={task?.title} autoComplete="off" />
      <DateField label={p.due} name="dueOn" defaultValue={task?.dueOn} />
      <TextAreaField label={p.note} name="note" maxLength={1000} rows={3} defaultValue={task?.note} />
    </FormDialog>
  )
}

export function TaskRow({ task }: { task: PlanTask }) {
  const { base, reload } = usePlan()
  const { busy, send } = useChange(reload)
  const confirm = useConfirm()
  const [editing, setEditing] = useState(false)
  const id = `task-${task.id}`
  const isLate = !task.doneOn && task.dueOn !== "" && task.dueOn < today()
  return (
    <Item role="listitem" className="flex-nowrap px-0">
      {editing && <TaskDialog task={task} onClose={() => setEditing(false)} />}
      <ItemMedia>
        <Checkbox id={id} className="size-5" checked={task.doneOn !== ""} disabled={busy} onCheckedChange={(isDone) => void send(`${base}/tasks/${task.id}`, { method: "PUT", body: { isDone } })} />
      </ItemMedia>
      <ItemContent className="min-w-0">
        <ItemTitle className="line-clamp-none flex w-auto flex-wrap">
          <Label htmlFor={id} className={task.doneOn ? "cursor-pointer leading-normal text-muted-foreground line-through" : "cursor-pointer leading-normal"}>
            <span className="[overflow-wrap:anywhere]">{task.title}</span>
          </Label>
          {isLate && <Badge variant="destructive">{p.late}</Badge>}
        </ItemTitle>
        <ItemDescription className="line-clamp-none text-start whitespace-pre-line [overflow-wrap:anywhere]">{[task.dueOn ? dayText(task.dueOn) : p.anyTime, task.note].filter(Boolean).join("\n")}</ItemDescription>
      </ItemContent>
      <ItemActions>
        <RowMenu name={task.title}>
          <DropdownMenuItem onClick={() => setEditing(true)}>{m.edit}</DropdownMenuItem>
          <DropdownMenuItem variant="destructive" onClick={() => confirm(deletion(task.title, () => send(`${base}/tasks/${task.id}`, { method: "DELETE" })))}>
            {m.delete}
          </DropdownMenuItem>
        </RowMenu>
      </ItemActions>
    </Item>
  )
}

/** The customs whose tasks are not all in the plan. */
function AddCustom() {
  const { plan, base, reload } = usePlan()
  const { send } = useChange(reload)
  const present = new Set(plan.tasks.map(({ source }) => source))
  const missing = customsFor(locale).filter((custom) => Object.keys(CUSTOM_TASKS[custom]).some((key) => !present.has(key)))
  if (missing.length === 0) return null
  return (
    <FormDialog title={p.addCustom} description={p.customsHint} submitLabel={m.save} trigger={<Button variant="outline">{p.addCustom}</Button>} onSave={(form) => send(`${base}/customs`, { body: { custom: formValues(form).custom as PlanCustom } })}>
      <SelectField label={p.customs} name="custom" options={missing.map((custom) => [custom, p.customNames[custom]] as const)} />
    </FormDialog>
  )
}

const monthOf = (day: string) => (day ? new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }).format(new Date(`${day}T12:00`)) : p.anyTime)

/** Every task by the month it belongs to. */
export function TasksTab() {
  const { tasks } = usePlan().plan
  const done = tasks.filter(({ doneOn }) => doneOn).length
  const months = [...new Set(tasks.map(({ dueOn }) => monthOf(dueOn)))]
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <TaskDialog />
        <AddCustom />
        <p className="ms-auto text-sm text-muted-foreground">{fill(p.progress, done, tasks.length)}</p>
      </div>
      {tasks.length === 0 && <Hint>{p.noTasks}</Hint>}
      {months.map((month) => (
        <Section key={month} title={month}>
          <Rows>{tasks.filter(({ dueOn }) => monthOf(dueOn) === month).map((task) => <TaskRow key={task.id} task={task} />)}</Rows>
        </Section>
      ))}
    </>
  )
}
