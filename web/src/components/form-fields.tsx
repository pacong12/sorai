import { cn } from "cn"
import { UploadIcon } from "lucide-react"
import { useId, useRef, useState, type ComponentProps, type ReactNode } from "react"
import { Choice, type ChoiceProps, type Option, type OptionGroup } from "@/components/choice"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { m } from "@/lib/i18n"

export type { Option, OptionGroup }

function Labeled({ label, children }: { label: string; children: (id: string) => ReactNode }) {
  const id = useId()
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {children(id)}
    </Field>
  )
}

export function TextField({ label, ...props }: { label: string } & Omit<ComponentProps<typeof Input>, "id">) {
  return <Labeled label={label}>{(id) => <Input id={id} {...props} />}</Labeled>
}

export function TextAreaField({ label, ...props }: { label: string } & Omit<ComponentProps<typeof Textarea>, "id">) {
  return <Labeled label={label}>{(id) => <Textarea id={id} {...props} />}</Labeled>
}

/** Sends "on", or its own value, in a form when checked; nothing when not. */
export function CheckboxField({ label, className, ...props }: { label: string; className?: string } & Omit<ComponentProps<typeof Checkbox>, "id" | "className">) {
  const id = useId()
  return (
    <Field orientation="horizontal" className={cn("min-h-11", className)}>
      <Checkbox id={id} {...props} />
      <FieldLabel htmlFor={id} className="font-normal">
        {label}
      </FieldLabel>
    </Field>
  )
}

export function SelectField({ label, ...props }: { label: string } & Omit<ChoiceProps, "id">) {
  return <Labeled label={label}>{(id) => <Choice id={id} className="w-full" {...props} />}</Labeled>
}

/** A file next to the other fields of a form, with our own button instead of the browser's. */
export function FileField({ label, ...props }: { label: string } & Omit<ComponentProps<typeof Input>, "id" | "type" | "onChange">) {
  const [name, setName] = useState("")
  const input = useRef<HTMLInputElement>(null)
  return (
    <Labeled label={label}>
      {(id) => (
        <div className="relative flex min-w-0 items-center gap-3">
          <Button id={id} type="button" variant="outline" onClick={() => input.current?.click()}>
            <UploadIcon data-icon="inline-start" />
            {m.chooseFile}
          </Button>
          <span className="min-w-0 truncate text-sm text-muted-foreground">{name}</span>
          <Input ref={input} type="file" tabIndex={-1} aria-hidden="true" onChange={(event) => setName(event.target.files?.[0]?.name ?? "")} className="pointer-events-none absolute inset-x-0 bottom-0 -z-1 h-px p-0 opacity-0" {...props} />
        </div>
      )}
    </Labeled>
  )
}

/** The named text inputs of a form as a JSON body. */
export function formValues(form: HTMLFormElement): Record<string, string> {
  return Object.fromEntries([...new FormData(form)].filter((entry): entry is [string, string] => typeof entry[1] === "string"))
}
