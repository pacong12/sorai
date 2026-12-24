import { cn } from "cn"
import { useId, type ComponentProps, type ReactNode } from "react"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOptGroup, NativeSelectOption } from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"

export type Option = readonly [value: string, label: string]
export type OptionGroup = { label: string; options: readonly Option[] }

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

const optionElement = ([value, label]: Option) => (
  <NativeSelectOption key={value} value={value}>
    {label}
  </NativeSelectOption>
)

type SelectFieldProps = { label: string; options?: readonly Option[]; groups?: readonly OptionGroup[] } & Omit<ComponentProps<typeof NativeSelect>, "id" | "children">

export function SelectField({ label, options = [], groups = [], ...props }: SelectFieldProps) {
  return (
    <Labeled label={label}>
      {(id) => (
        <NativeSelect id={id} {...props}>
          {options.map(optionElement)}
          {groups.map((group) => (
            <NativeSelectOptGroup key={group.label} label={group.label}>
              {group.options.map(optionElement)}
            </NativeSelectOptGroup>
          ))}
        </NativeSelect>
      )}
    </Labeled>
  )
}

/** The named text inputs of a form as a JSON body. */
export function formValues(form: HTMLFormElement): Record<string, string> {
  return Object.fromEntries([...new FormData(form)].filter((entry): entry is [string, string] => typeof entry[1] === "string"))
}
