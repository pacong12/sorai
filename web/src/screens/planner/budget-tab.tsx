import { PLAN_CATEGORIES, type PlanCategory, planTotals } from "@domain/planner"
import { FormDialog } from "@/components/form-dialog"
import { formValues } from "@/components/form-fields"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Item, ItemContent, ItemDescription, ItemGroup, ItemTitle } from "@/components/ui/item"
import { Progress } from "@/components/ui/progress"
import { m } from "@/lib/i18n"
import { useChange } from "@/lib/use-api"
import { Rows, Section } from "../page/page-kit"
import { AmountField, amountOf, money, p, usePlan } from "./planner-kit"

export function MoneyStats({ totals, budget, currency }: { totals: ReturnType<typeof planTotals>; budget: number; currency: string }) {
  const { booked, paid, left } = totals
  const isOver = budget > 0 && left < 0
  const items = [[p.totalBudget, budget], [p.booked, booked], [p.paid, paid], ...(budget > 0 ? [[isOver ? p.over : p.left, Math.abs(left)] as const] : [])] as const
  return (
    <ItemGroup className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,12.5rem),1fr))] gap-3">
      {items.map(([label, amount]) => (
        <Item key={label} role="listitem" variant="outline">
          <ItemContent className="min-w-0">
            <ItemTitle className="line-clamp-none text-xl font-semibold [overflow-wrap:anywhere] tabular-nums">{money(amount, currency)}</ItemTitle>
            <ItemDescription className="text-start">{label === p.over ? <Badge variant="destructive">{label}</Badge> : label}</ItemDescription>
          </ItemContent>
        </Item>
      ))}
    </ItemGroup>
  )
}

function Envelope({ category }: { category: PlanCategory }) {
  const { plan, base, reload } = usePlan()
  const { send } = useChange(reload)
  const { currency } = plan.planner
  const planned = plan.envelopes.find((envelope) => envelope.category === category)?.amount ?? 0
  const booked = plan.vendors.filter((vendor) => vendor.category === category && vendor.state === "booked").reduce((sum, { price }) => sum + price, 0)
  const isOver = planned > 0 && booked > planned
  const name = p.categories[category]
  return (
    <Item role="listitem" className="px-0">
      <ItemContent className="min-w-0 basis-48 gap-2">
        <ItemTitle className="line-clamp-none flex w-auto flex-wrap">
          {name}
          {isOver && <Badge variant="destructive">{p.over}</Badge>}
        </ItemTitle>
        <Progress value={planned ? Math.min(100, (booked / planned) * 100) : 0} aria-label={`${name}: ${p.booked}`} />
        <ItemDescription className="line-clamp-none text-start tabular-nums">
          {p.booked}: {money(booked, currency)}. {p.planned}: {money(planned, currency)}
        </ItemDescription>
      </ItemContent>
      <FormDialog
        title={name}
        submitLabel={m.save}
        trigger={
          <Button size="sm" variant="outline" aria-label={`${p.setAmount}: ${name}`}>
            {p.setAmount}
          </Button>
        }
        onSave={(form) => send(`${base}/envelopes/${category}`, { method: "PUT", body: { amount: amountOf(formValues(form).amount) } })}
      >
        <AmountField label={p.planned} name="amount" defaultValue={planned} currency={currency} />
      </FormDialog>
    </Item>
  )
}

export function BudgetTab() {
  const { plan, base, reload } = usePlan()
  const { send } = useChange(reload)
  const { planner, isOwner } = plan
  const { title, eventOn, currency, pageId, remind, budget } = planner
  const totals = planTotals({ budget, envelopes: plan.envelopes, vendors: plan.vendors, payments: plan.payments })
  return (
    <>
      <Section
        title={p.totalBudget}
        action={
          isOwner && (
            <FormDialog title={p.totalBudget} submitLabel={m.save} trigger={<Button size="sm" variant="outline">{p.setAmount}</Button>} onSave={(form) => send(base, { method: "PUT", body: { title, eventOn, currency, pageId, remind, budget: amountOf(formValues(form).budget) } })}>
              <AmountField label={p.totalBudget} name="budget" defaultValue={budget} currency={currency} />
            </FormDialog>
          )
        }
      >
        <MoneyStats totals={totals} budget={budget} currency={currency} />
      </Section>
      <Section title={`${p.planned}: ${money(totals.planned, currency)}`} description={p.envelopesIntro}>
        <Rows>{PLAN_CATEGORIES.map((category) => <Envelope key={category} category={category} />)}</Rows>
      </Section>
    </>
  )
}
