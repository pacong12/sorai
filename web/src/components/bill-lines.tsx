import { z } from "zod"
import { BILL_ITEMS, normalTotal } from "@domain/billing"
import { CURRENCIES, type Currency } from "@domain/regions"
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { NormalPrice } from "@/components/normal-price"
import { formatPrice, itemName, m, site } from "@/lib/i18n"

export const billLineSchema = z.object({ code: z.enum([...BILL_ITEMS, "minimum", "discount", "credit"]), quantity: z.number(), unitAmount: z.number() })
export const currencySchema = z.enum(CURRENCIES)
export type BillLine = z.infer<typeof billLineSchema>

type BillLinesProps = { lines: readonly BillLine[]; totalAmount: number; currency: Currency; /** Rows between the items and the total, as printed on a receipt. */ extra?: readonly (readonly [label: string, amount: number])[] }

/** An itemised bill: what, how many, how much. */
export function BillLines({ lines, totalAmount, currency, extra = [] }: BillLinesProps) {
  const money = (amount: number) => formatPrice(amount, currency)
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="ps-0">{m.receiptItem}</TableHead>
          <TableHead className="pe-0 text-end">{site.total}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {lines.map(({ code, quantity, unitAmount }) => (
          <TableRow key={code}>
            <TableCell className="ps-0 whitespace-normal">
              <span className="block">{itemName(code)}</span>
              {quantity > 1 && (
                <bdi className="block text-sm text-muted-foreground tabular-nums">
                  {quantity} × {money(unitAmount)}
                </bdi>
              )}
            </TableCell>
            <TableCell className="pe-0 text-end tabular-nums">{money(quantity * unitAmount)}</TableCell>
          </TableRow>
        ))}
        {extra.map(([label, amount]) => (
          <TableRow key={label}>
            <TableCell className="ps-0 whitespace-normal">{label}</TableCell>
            <TableCell className="pe-0 text-end tabular-nums">{money(amount)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
      <TableFooter className="bg-transparent">
        <TableRow className="text-base font-semibold">
          <TableCell className="ps-0">{site.total}</TableCell>
          <TableCell className="pe-0 text-end tabular-nums">
            <NormalPrice normal={normalTotal(lines)} now={totalAmount} currency={currency} />
            {money(totalAmount)}
          </TableCell>
        </TableRow>
      </TableFooter>
    </Table>
  )
}
