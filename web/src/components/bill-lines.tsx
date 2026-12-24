import { z } from "zod"
import { BILL_ITEMS } from "@domain/billing"
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { formatRupiah, m, site } from "@/lib/i18n"

export const billLineSchema = z.object({ code: z.enum(BILL_ITEMS), quantity: z.number(), unitIdr: z.number() })
export type BillLine = z.infer<typeof billLineSchema>

type BillLinesProps = { lines: readonly BillLine[]; totalIdr: number; /** Rows between the items and the total, as printed on a receipt. */ extra?: readonly (readonly [label: string, amountIdr: number])[] }

/** An itemised bill: what, how many, how much. */
export function BillLines({ lines, totalIdr, extra = [] }: BillLinesProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="ps-0">{m.receiptItem}</TableHead>
          <TableHead className="pe-0 text-end">{site.total}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {lines.map(({ code, quantity, unitIdr }) => (
          <TableRow key={code}>
            <TableCell className="ps-0 whitespace-normal">
              <span className="block">{site.billItems[code]}</span>
              {quantity > 1 && (
                <bdi className="block text-sm text-muted-foreground tabular-nums">
                  {quantity} × {formatRupiah(unitIdr)}
                </bdi>
              )}
            </TableCell>
            <TableCell className="pe-0 text-end tabular-nums">{formatRupiah(quantity * unitIdr)}</TableCell>
          </TableRow>
        ))}
        {extra.map(([label, amount]) => (
          <TableRow key={label}>
            <TableCell className="ps-0 whitespace-normal">{label}</TableCell>
            <TableCell className="pe-0 text-end tabular-nums">{formatRupiah(amount)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
      <TableFooter className="bg-transparent">
        <TableRow className="text-base font-semibold">
          <TableCell className="ps-0">{site.total}</TableCell>
          <TableCell className="pe-0 text-end tabular-nums">{formatRupiah(totalIdr)}</TableCell>
        </TableRow>
      </TableFooter>
    </Table>
  )
}
