import { useState, type FormEvent } from "react"
import { saleDay } from "@domain/discounts"
import { formValues, TextField } from "@/components/form-fields"
import { Button } from "@/components/ui/button"
import { locale, m, site } from "@/lib/i18n"
import { useChange } from "@/lib/use-api"
import { usePage } from "./page-kit"

/** T-098: what is taken off now, and the place for a code. */
export function DiscountSection({ onChange }: { onChange: () => Promise<void> }) {
  const { data, reload, base } = usePage()
  const { discount } = data
  const [isOpen, setOpen] = useState(false)
  const { busy, send } = useChange(async () => void (await Promise.all([reload(), onChange()])))
  const save = (code: string) => send(`${base}/discount`, { method: "PUT", body: { code } })
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (await save(formValues(event.currentTarget).code ?? "")) setOpen(false)
  }
  return (
    <div className="flex flex-col items-start gap-3 text-sm">
      {discount && (
        <p className="font-medium">{discount.isPublic ? site.sale(discount.percent, saleDay(discount.lastDay, locale)) : m.discountActive(discount.code, discount.percent, saleDay(discount.lastDay, locale))}</p>
      )}
      {discount && !discount.isPublic ? (
        <Button size="sm" variant="outline" disabled={busy} onClick={() => void save("")}>
          {m.removeCode}
        </Button>
      ) : isOpen ? (
        <form onSubmit={(event) => void submit(event)} className="flex w-full items-end gap-2">
          <TextField label={m.discountCode} name="code" required maxLength={40} dir="ltr" autoComplete="off" autoCapitalize="characters" autoFocus />
          <Button type="submit" disabled={busy}>
            {m.applyCode}
          </Button>
        </form>
      ) : (
        <Button size="sm" variant="link" className="px-0" onClick={() => setOpen(true)}>
          {m.discountCode}
        </Button>
      )}
    </div>
  )
}
