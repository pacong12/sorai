import { useState } from "react"
import { deletion, useConfirm } from "@/components/confirm"
import { RowMenu } from "@/components/data-list"
import { DateField } from "@/components/date-field"
import { FormDialog } from "@/components/form-dialog"
import { formValues, TextField } from "@/components/form-fields"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { DropdownMenuItem } from "@/components/ui/dropdown-menu"
import { m } from "@/lib/i18n"
import { useChange } from "@/lib/use-api"
import { Row } from "../page/page-kit"
import { AmountField, amountOf, dayText, money, p, type PlanPayment, today, usePlan } from "./planner-kit"

/** For a new payment pass the vendor; for an existing one `onClose` too, since a menu opens it. */
export function PaymentDialog({ vendor, payment, onClose }: { vendor: { id: number; name: string }; payment?: PlanPayment; onClose?: () => void }) {
  const { plan, base, reload } = usePlan()
  const { send } = useChange(reload)
  const save = (form: HTMLFormElement) => {
    const { label, amount, dueOn, paidOn } = formValues(form)
    return send(payment ? `${base}/payments/${payment.id}` : `${base}/payments`, { method: payment ? "PUT" : "POST", body: { vendorId: vendor.id, label, amount: amountOf(amount), dueOn, paidOn } })
  }
  return (
    <FormDialog
      title={payment ? p.editPayment : p.addPayment}
      description={vendor.name}
      submitLabel={m.save}
      onSave={save}
      {...(onClose ? { onClose } : { trigger: <Button size="sm" variant="outline" aria-label={`${p.addPayment}: ${vendor.name}`}>{p.addPayment}</Button> })}
    >
      <TextField label={p.paymentLabel} name="label" required maxLength={120} defaultValue={payment?.label} autoComplete="off" />
      <AmountField label={p.amount} name="amount" required defaultValue={payment?.amount ?? 0} currency={plan.planner.currency} />
      <DateField label={p.due} name="dueOn" defaultValue={payment?.dueOn} />
      <DateField label={p.paidOn} name="paidOn" defaultValue={payment?.paidOn} />
    </FormDialog>
  )
}

export function PaymentRow({ payment, withVendor = false }: { payment: PlanPayment; withVendor?: boolean }) {
  const { plan, base, reload } = usePlan()
  const { busy, send } = useChange(reload)
  const confirm = useConfirm()
  const [editing, setEditing] = useState(false)
  const { id, vendorId, label, amount, dueOn, paidOn } = payment
  const vendor = plan.vendors.find((choice) => choice.id === vendorId)
  const name = withVendor && vendor ? `${vendor.name}: ${label}` : label
  const isLate = !paidOn && dueOn !== "" && dueOn < today()
  const day = paidOn ? `${p.paidOn} ${dayText(paidOn)}` : dueOn ? dayText(dueOn) : p.anyTime
  return (
    <>
      {editing && vendor && <PaymentDialog vendor={vendor} payment={payment} onClose={() => setEditing(false)} />}
      <Row
        title={name}
        detail={`${money(amount, plan.planner.currency)}, ${day}`}
        badges={paidOn ? <Badge variant="secondary">{p.paid}</Badge> : isLate && <Badge variant="destructive">{p.late}</Badge>}
        actions={
          <>
            {!paidOn && (
              <Button size="sm" variant="outline" disabled={busy} aria-label={`${p.markPaid}: ${name}`} onClick={() => void send(`${base}/payments/${id}`, { method: "PUT", body: { vendorId, label, amount, dueOn, paidOn: today() } })}>
                {p.markPaid}
              </Button>
            )}
            <RowMenu name={name}>
              <DropdownMenuItem onClick={() => setEditing(true)}>{m.edit}</DropdownMenuItem>
              <DropdownMenuItem variant="destructive" onClick={() => confirm(deletion(name, () => send(`${base}/payments/${id}`, { method: "DELETE" })))}>
                {m.delete}
              </DropdownMenuItem>
            </RowMenu>
          </>
        }
      />
    </>
  )
}
