import { useState } from "react"
import { normalizePhone } from "@domain/phone"
import { PLAN_CATEGORIES, VENDOR_STATES } from "@domain/planner"
import { whatsappUrl } from "@domain/whatsapp"
import { deletion, useConfirm } from "@/components/confirm"
import { RowMenu } from "@/components/data-list"
import { FormDialog } from "@/components/form-dialog"
import { formValues, SelectField, TextAreaField, TextField } from "@/components/form-fields"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { DropdownMenuItem } from "@/components/ui/dropdown-menu"
import { m } from "@/lib/i18n"
import { useChange } from "@/lib/use-api"
import { Hint, Row, Rows, Section } from "../page/page-kit"
import { PaymentDialog, PaymentRow } from "./payments"
import { AmountField, amountOf, money, p, type PlanVendor, usePlan } from "./planner-kit"

function VendorDialog({ vendor, onClose }: { vendor?: PlanVendor; onClose?: () => void }) {
  const { plan, base, reload } = usePlan()
  const { send } = useChange(reload)
  const save = (form: HTMLFormElement) => {
    const { category, name, phone, state, price, note } = formValues(form)
    return send(vendor ? `${base}/vendors/${vendor.id}` : `${base}/vendors`, { method: vendor ? "PUT" : "POST", body: { category, name, phone, state, price: amountOf(price), note } })
  }
  return (
    <FormDialog title={vendor ? p.editVendor : p.addVendor} submitLabel={m.save} onSave={save} {...(onClose ? { onClose } : { trigger: <Button>{p.addVendor}</Button> })}>
      <TextField label={p.vendorName} name="name" required maxLength={120} defaultValue={vendor?.name} autoComplete="off" />
      <SelectField label={p.category} name="category" options={PLAN_CATEGORIES.map((category) => [category, p.categories[category]] as const)} defaultValue={vendor?.category ?? PLAN_CATEGORIES[0]} />
      <SelectField label={m.status} name="state" options={VENDOR_STATES.map((state) => [state, state === "booked" ? p.isBooked : p.candidate] as const)} defaultValue={vendor?.state ?? "candidate"} />
      <AmountField label={p.price} name="price" defaultValue={vendor?.price ?? 0} currency={plan.planner.currency} />
      <TextField label={p.phone} name="phone" type="tel" dir="ltr" maxLength={30} pattern="[+\d\s().\/\-]*" defaultValue={vendor?.phone} autoComplete="off" />
      <TextAreaField label={p.note} name="note" maxLength={1000} rows={3} defaultValue={vendor?.note} />
    </FormDialog>
  )
}

/** With the country in front, or an Indonesian mobile number, it can be a WhatsApp chat; anything else is a call. */
function phoneLink(phone: string): string {
  const number = /^\s*(\+|08)/.test(phone) ? normalizePhone(phone) : null
  return number ? whatsappUrl(number, "") : `tel:${phone.replace(/[^+\d]/g, "")}`
}

function VendorCard({ vendor }: { vendor: PlanVendor }) {
  const { plan, base, reload } = usePlan()
  const { send } = useChange(reload)
  const confirm = useConfirm()
  const [editing, setEditing] = useState(false)
  const { id, name, phone, state, price, note } = vendor
  const payments = plan.payments.filter(({ vendorId }) => vendorId === id)
  return (
    <>
      {editing && <VendorDialog vendor={vendor} onClose={() => setEditing(false)} />}
      <Row
        title={name}
        badges={<Badge variant={state === "booked" ? "default" : "outline"}>{state === "booked" ? p.isBooked : p.candidate}</Badge>}
        detail={
          <span className="flex flex-col whitespace-pre-line">
            {price > 0 && <span className="tabular-nums">{money(price, plan.planner.currency)}</span>}
            {phone && (
              <a href={phoneLink(phone)} target="_blank" rel="noopener noreferrer" className="self-start">
                <bdi dir="ltr">{phone}</bdi>
              </a>
            )}
            {note}
          </span>
        }
        actions={
          plan.seesMoney && (
            <>
              <PaymentDialog vendor={vendor} />
              <RowMenu name={name}>
                <DropdownMenuItem onClick={() => setEditing(true)}>{m.edit}</DropdownMenuItem>
                <DropdownMenuItem variant="destructive" onClick={() => confirm(deletion(name, () => send(`${base}/vendors/${id}`, { method: "DELETE" })))}>
                  {m.delete}
                </DropdownMenuItem>
              </RowMenu>
            </>
          )
        }
      />
      {payments.length > 0 && (
        <div className="mb-3 rounded-md bg-muted/50 px-4">
          <Rows>{payments.map((payment) => <PaymentRow key={payment.id} payment={payment} />)}</Rows>
        </div>
      )}
    </>
  )
}

export function VendorsTab() {
  const { vendors, seesMoney } = usePlan().plan
  const groups = PLAN_CATEGORIES.map((category) => [category, vendors.filter((vendor) => vendor.category === category)] as const).filter(([, list]) => list.length > 0)
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-prose text-muted-foreground">{p.vendorsIntro}</p>
        {seesMoney && <VendorDialog />}
      </div>
      {groups.length === 0 && <Hint>{p.noVendors}</Hint>}
      {groups.map(([category, list]) => (
        <Section key={category} title={p.categories[category]}>
          <Rows>{list.map((vendor) => <VendorCard key={vendor.id} vendor={vendor} />)}</Rows>
        </Section>
      ))}
    </>
  )
}
