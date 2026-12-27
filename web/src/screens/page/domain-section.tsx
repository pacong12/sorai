import { GlobeIcon } from "lucide-react"
import { z } from "zod"
import { DOMAIN_STATES } from "@domain/custom-domain"
import { deletion, useConfirm } from "@/components/confirm"
import { CopyLinkButton } from "@/components/copy-button"
import { FormDialog } from "@/components/form-dialog"
import { formValues, TextField } from "@/components/form-fields"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { formatPrice, m } from "@/lib/i18n"
import { useApi, useChange } from "@/lib/use-api"
import { BillNotice } from "./bill-tab"
import { Hint, Section, usePage } from "./page-kit"

const domainSchema = z.object({
  isAvailable: z.boolean(),
  domain: z.object({ hostname: z.string(), state: z.enum(DOMAIN_STATES), isPaid: z.boolean(), record: z.object({ name: z.string(), target: z.string() }) }).nullable(),
})
type Domain = NonNullable<z.infer<typeof domainSchema>["domain"]>

/** What to type at the company that sold the domain. */
function DnsRecord({ record: { name, target } }: { record: Domain["record"] }) {
  const facts = [[m.recordType, "CNAME"], [m.recordName, name], [m.recordTarget, target]] as const
  return (
    <div className="flex flex-col gap-3">
      <Hint>{m.recordIntro}</Hint>
      <dl className="grid gap-x-6 gap-y-3 rounded-lg border p-4 sm:grid-cols-3">
        {facts.map(([term, value]) => (
          <div key={term} className="min-w-0">
            <dt className="text-sm text-muted-foreground">{term}</dt>
            <dd className="font-medium [overflow-wrap:anywhere]"><bdi dir="ltr">{value}</bdi></dd>
          </div>
        ))}
      </dl>
      <div><CopyLinkButton value={target} label={m.copyTarget} /></div>
      {name === "@" && <Hint>{m.recordBare}</Hint>}
    </div>
  )
}

/** T-119: the page under a domain that the owner bought elsewhere. Hidden while the server has no key for it. */
export function DomainSection() {
  const { data: page, base, reload: reloadPage } = usePage()
  const { data, reload } = useApi(`${base}/domain`, domainSchema)
  // The address of the page changes with it.
  const { busy, send } = useChange(async () => void (await Promise.all([reload(), reloadPage()])))
  const confirm = useConfirm()
  if (!data?.isAvailable || !page.isOwner) return null
  const { domain } = data
  const trigger = (
    <Button variant="outline">
      <GlobeIcon data-icon="inline-start" />
      {domain ? m.changeDomain : m.useDomain}
    </Button>
  )
  return (
    <Section title={m.domainTitle} description={m.domainIntro(formatPrice(page.prices.domain, page.prices.currency))}>
      {domain && (
        <>
          <p className="flex flex-wrap items-center gap-2 font-medium [overflow-wrap:anywhere]">
            <bdi dir="ltr">{domain.hostname}</bdi>
            <Badge variant={domain.state === "active" ? "default" : domain.state === "problem" ? "destructive" : "outline"}>{m.domainStates[domain.state]}</Badge>
          </p>
          {domain.state !== "active" && <DnsRecord record={domain.record} />}
          {!(domain.isPaid && page.page.status === "published") && <Hint>{m.domainAfterPay}</Hint>}
          {!domain.isPaid && <BillNotice base={base} totalAmount={page.bill.totalAmount} currency={page.bill.currency} />}
        </>
      )}
      <div className="flex flex-wrap gap-2">
        <FormDialog title={domain ? m.changeDomain : m.useDomain} description={m.useDomainIntro} submitLabel={m.save} trigger={trigger} onSave={(form) => send(`${base}/domain`, { method: "PUT", body: { hostname: formValues(form).hostname ?? "" }, done: "ok_saved" })}>
          <TextField label={m.domainName} name="hostname" defaultValue={domain?.hostname} required maxLength={200} placeholder="www.rinadito.com" autoComplete="off" />
        </FormDialog>
        {domain && domain.state !== "active" && (
          <Button variant="ghost" disabled={busy} onClick={() => void reload()}>{m.checkAgain}</Button>
        )}
        {domain && (
          <Button variant="ghost" disabled={busy} onClick={() => confirm(deletion(domain.hostname, () => send(`${base}/domain`, { method: "DELETE", done: "ok_deleted" })))}>{m.delete}</Button>
        )}
      </div>
    </Section>
  )
}
