import { Link } from "react-router"
import { planTotals } from "@domain/planner"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { m } from "@/lib/i18n"
import { Hint, Rows, Section, Stats } from "../page/page-kit"
import { MoneyStats } from "./budget-tab"
import { PaymentRow } from "./payments"
import { fill, p, usePlan } from "./planner-kit"
import { TaskRow } from "./tasks-tab"

const SHOWN = 5

/** What matters now: the next tasks, the next payments, the money and the guests. */
export function OverviewTab() {
  const { plan } = usePlan()
  const { planner, tasks, payments, guests, seesMoney, isOwner } = plan
  const open = tasks.filter(({ doneOn }) => !doneOn)
  const done = tasks.length - open.length
  const unpaid = payments.filter(({ paidOn }) => !paidOn)
  const totals = planTotals({ budget: planner.budget, envelopes: plan.envelopes, vendors: plan.vendors, payments })
  const home = `/planner/${planner.id}`
  const all = (path: string) => (
    <Button size="sm" variant="ghost" render={<Link to={`${home}/${path}`} />}>
      {m.manage}
    </Button>
  )
  return (
    <>
      <Section title={p.nextTasks} description={fill(p.progress, done, tasks.length)} action={all("tasks")}>
        <Progress value={tasks.length ? (done / tasks.length) * 100 : 0} aria-label={p.checklist} />
        {open.length === 0 ? <Hint>{p.noTasks}</Hint> : <Rows>{open.slice(0, SHOWN).map((task) => <TaskRow key={task.id} task={task} />)}</Rows>}
      </Section>
      {seesMoney && (
        <Section title={p.budget} action={all("budget")}>
          <MoneyStats totals={totals} budget={planner.budget} currency={planner.currency} />
        </Section>
      )}
      {seesMoney && (
        <Section title={p.nextPayments} action={all("vendors")}>
          {unpaid.length === 0 ? <Hint>{p.noPayments}</Hint> : <Rows>{unpaid.slice(0, SHOWN).map((payment) => <PaymentRow key={payment.id} payment={payment} withVendor />)}</Rows>}
        </Section>
      )}
      {guests && (
        <Section title={p.guests} description={guests.title}>
          <Stats items={[[p.coming, guests.attendingPax], [p.waiting, guests.unanswered]]} />
        </Section>
      )}
      {!guests && isOwner && (
        <Section title={p.guests} description={p.connectHint}>
          <div className="flex flex-wrap gap-2">
            {plan.weddings.length > 0 && <Button variant="outline" render={<Link to={`${home}/settings`} />}>{p.connect}</Button>}
            <Button variant="outline" render={<Link to="/pages/new" />}>{p.makeInvite}</Button>
          </div>
        </Section>
      )}
    </>
  )
}
