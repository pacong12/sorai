import { CalendarIcon, XIcon } from "lucide-react"
import { useId, useRef, useState } from "react"
import type { DropdownProps } from "react-day-picker"
import * as locales from "react-day-picker/locale"
import { Choice } from "@/components/choice"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { locale, m } from "@/lib/i18n"

const CALENDARS = { id: locales.id, en: locales.enUS, ms: locales.ms, es: locales.es, pt: locales.pt, fr: locales.fr, de: locales.de, ar: locales.ar, hi: locales.hi, zh: locales.zhCN, ja: locales.ja, ko: locales.ko }
const FIRST_YEAR = 1920
const YEARS_AHEAD = 10

const two = (value: number) => String(value).padStart(2, "0")
/** Days are kept as they are written, "2027-02-13", so no time zone can move them. */
const toText = (day: Date) => `${day.getFullYear()}-${two(day.getMonth() + 1)}-${two(day.getDate())}`
const toDay = (text: string) => (text ? new Date(`${text}T12:00`) : undefined)
const written = (text: string) => new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(toDay(text))

/** The month and the year above the calendar. */
function CalendarChoice({ options = [], value, onChange, "aria-label": label }: DropdownProps) {
  return (
    <Choice
      size="sm"
      aria-label={label ?? ""}
      options={options.map((option) => [String(option.value), option.label] as const)}
      value={String(value)}
      onValueChange={(next) => onChange?.({ target: { value: next } } as React.ChangeEvent<HTMLSelectElement>)}
    />
  )
}

type DateFieldProps = { label: string; name: string; defaultValue?: string | undefined; required?: boolean; disabled?: boolean | undefined; /** Also asks for the time of day. */ withTime?: boolean }

/** Sends "2027-02-13", or "2027-02-13T19:00" with a time, under `name`. */
export function DateField({ label, name, defaultValue = "", required = false, disabled = false, withTime = false }: DateFieldProps) {
  const id = useId()
  const [day, setDay] = useState(defaultValue.slice(0, 10))
  const [time, setTime] = useState(defaultValue.slice(11, 16))
  const [isOpen, setOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  const isMissing = !day || (withTime && !time)
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <div className="relative flex gap-2">
        <Popover open={isOpen} onOpenChange={setOpen}>
          <PopoverTrigger render={<Button id={id} ref={button} type="button" variant="outline" disabled={disabled} className="min-w-0 flex-1 justify-start font-normal" />}>
            <CalendarIcon data-icon="inline-start" />
            {day ? written(day) : <span className="text-muted-foreground">{m.chooseDate}</span>}
          </PopoverTrigger>
          <PopoverContent align="start" className="w-auto">
            <Calendar
              mode="single"
              captionLayout="dropdown"
              locale={CALENDARS[locale]}
              startMonth={new Date(FIRST_YEAR, 0)}
              endMonth={new Date(new Date().getFullYear() + YEARS_AHEAD, 11)}
              // Above the bar with the arrows, which is as wide as the calendar.
              classNames={{ dropdowns: "relative z-1 mx-auto flex h-(--cell-size) w-fit items-center gap-1.5" }}
              components={{ Dropdown: CalendarChoice }}
              {...(day ? { defaultMonth: toDay(day), selected: toDay(day) } : {})}
              onSelect={(next: Date | undefined) => {
                if (next) setDay(toText(next))
                setOpen(false)
              }}
            />
          </PopoverContent>
        </Popover>
        {withTime && <Input type="time" aria-label={`${label}: ${m.timeOfDay}`} value={time} onChange={(event) => setTime(event.target.value)} disabled={disabled} className="w-28 appearance-none [&::-webkit-calendar-picker-indicator]:hidden" />}
        {!required && day && (
          <Button
            type="button"
            size="icon"
            variant="ghost"
            aria-label={`${m.clearDate}: ${label}`}
            disabled={disabled}
            onClick={() => {
              setDay("")
              setTime("")
            }}
          >
            <XIcon />
          </Button>
        )}
        {/* Holds the value for the form; the browser points here when it is missing. */}
        <Input
          name={name}
          value={isMissing ? "" : withTime ? `${day}T${time}` : day}
          required={required || (withTime && Boolean(day || time))}
          disabled={disabled}
          onChange={() => {}}
          onFocus={() => button.current?.focus()}
          tabIndex={-1}
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 -z-1 h-px opacity-0"
        />
      </div>
    </Field>
  )
}
