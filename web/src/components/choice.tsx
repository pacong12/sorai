import type { ComponentProps } from "react"
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select"

export type Option = readonly [value: string, label: string]
export type OptionGroup = { label: string; options: readonly Option[] }

export type ChoiceProps = {
  options?: readonly Option[] | undefined
  groups?: readonly OptionGroup[] | undefined
  name?: string
  value?: string
  defaultValue?: string
  disabled?: boolean
  onValueChange?: (value: string) => void
} & Pick<ComponentProps<typeof SelectTrigger>, "id" | "size" | "className" | "title" | "aria-label">

const items = (options: readonly Option[]) =>
  options.map(([value, label]) => (
    <SelectItem key={value} value={value}>
      {label}
    </SelectItem>
  ))

/** One value out of a list. In a form it sends its value under `name`, like any other field. */
export function Choice({ options = [], groups = [], name, value, defaultValue, disabled, onValueChange, ...trigger }: ChoiceProps) {
  const labels = [...options, ...groups.flatMap((group) => group.options)].map(([value, label]) => ({ value, label }))
  const first = labels[0]?.value ?? ""
  return (
    <Select
      items={labels}
      {...(name === undefined ? {} : { name })}
      {...(disabled === undefined ? {} : { disabled })}
      {...(value === undefined ? { defaultValue: defaultValue ?? first } : { value })}
      onValueChange={(next) => onValueChange?.(next ?? "")}
    >
      <SelectTrigger {...trigger}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false} className="max-h-80">
        {items(options)}
        {groups.map((group) => (
          <SelectGroup key={group.label}>
            <SelectLabel>{group.label}</SelectLabel>
            {items(group.options)}
          </SelectGroup>
        ))}
      </SelectContent>
    </Select>
  )
}
