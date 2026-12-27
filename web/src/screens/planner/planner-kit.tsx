import { useState } from "react"
import { useOutletContext } from "react-router"
import { z } from "zod"
import { PLAN_CATEGORIES, VENDOR_STATES } from "@domain/planner"
import type { PlannerTexts } from "@i18n/planner-texts"
import { TextField } from "@/components/form-fields"
import { locale } from "@/lib/i18n"

/** Texts of the planner. Set once, before its screens are shown. */
export let p: PlannerTexts
export let fill: (text: string, n: string | number, t?: string | number) => string

export async function initPlannerTexts(): Promise<void> {
  const { fillIn, plannerTexts } = await import("@i18n/planner-texts")
  p = plannerTexts(locale)
  fill = fillIn
}

const taskSchema = z.object({ id: z.number(), title: z.string(), note: z.string(), dueOn: z.string(), doneOn: z.string(), source: z.string() })
const vendorSchema = z.object({ id: z.number(), category: z.enum(PLAN_CATEGORIES), name: z.string(), phone: z.string(), state: z.enum(VENDOR_STATES), price: z.number(), note: z.string() })
const paymentSchema = z.object({ id: z.number(), vendorId: z.number(), label: z.string(), amount: z.number(), dueOn: z.string(), paidOn: z.string() })

export const planSchema = z.object({
  planner: z.object({ id: z.number(), title: z.string(), eventOn: z.string(), currency: z.string(), budget: z.number(), pageId: z.number().nullable(), remind: z.boolean(), joinToken: z.string().nullable() }),
  isOwner: z.boolean(),
  seesMoney: z.boolean(),
  tasks: z.array(taskSchema),
  vendors: z.array(vendorSchema),
  envelopes: z.array(z.object({ category: z.enum(PLAN_CATEGORIES), amount: z.number() })),
  payments: z.array(paymentSchema),
  helpers: z.array(z.object({ userId: z.string(), name: z.string(), email: z.string(), seesMoney: z.boolean() })),
  guests: z.object({ pageId: z.number(), title: z.string(), yes: z.number(), no: z.number(), maybe: z.number(), unanswered: z.number(), attendingPax: z.number() }).nullable(),
  weddings: z.array(z.object({ id: z.number(), title: z.string(), slug: z.string() })),
})
export type Plan = z.infer<typeof planSchema>
export type PlanTask = z.infer<typeof taskSchema>
export type PlanVendor = z.infer<typeof vendorSchema>
export type PlanPayment = z.infer<typeof paymentSchema>

export type PlanContext = { plan: Plan; reload: () => Promise<void>; /** Of the API. */ base: string }
export const usePlan = () => useOutletContext<PlanContext>()

const two = (value: number) => String(value).padStart(2, "0")
/** Where the reader is, not in London. */
export function today(): string {
  const now = new Date()
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`
}

export const dayText = (day: string) => new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(new Date(`${day}T12:00`))
export const money = (amount: number, currency: string) => new Intl.NumberFormat(locale, { style: "currency", currency, maximumFractionDigits: 0 }).format(amount)

const grouped = new Intl.NumberFormat(`${locale}-u-nu-latn`)
const digits = (text: string) => text.replace(/\D/g, "").slice(0, 12)

/** An amount with its thousands apart while it is typed; read it back with `amountOf`. */
export function AmountField({ label, name, defaultValue = 0, currency, required }: { label: string; name: string; defaultValue?: number; currency: string; required?: boolean }) {
  const [text, setText] = useState(defaultValue ? String(defaultValue) : "")
  return <TextField label={`${label} (${currency})`} name={name} inputMode="numeric" autoComplete="off" dir="ltr" required={required} value={text && grouped.format(Number(text))} onChange={(event) => setText(digits(event.target.value))} />
}
export const amountOf = (text = "") => Number(digits(text))

const CURRENCY_OF: Partial<Record<typeof locale, string>> = { id: "IDR", ms: "MYR", hi: "INR", ja: "JPY", ko: "KRW", zh: "CNY", ar: "SAR", pt: "BRL", de: "EUR", fr: "EUR", es: "EUR" }
export const usualCurrency = () => CURRENCY_OF[locale] ?? "USD"
/** Every currency by its name, the reader's own first. */
export function currencyOptions(): [string, string][] {
  const names = new Intl.DisplayNames([locale], { type: "currency" })
  const all = Intl.supportedValuesOf("currency").map((code): [string, string] => [code, `${code}, ${names.of(code) ?? code}`])
  const usual = usualCurrency()
  return [...all.filter(([code]) => code === usual), ...all.filter(([code]) => code !== usual)]
}
