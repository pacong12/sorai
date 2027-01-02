import { DownloadIcon } from "lucide-react"
import { useState } from "react"
import { Bar, BarChart, CartesianGrid, ReferenceLine, XAxis, YAxis } from "recharts"
import { z } from "zod"
import { BILL_ITEMS } from "@domain/billing"
import { EXPENSE_CATEGORIES, type ExpenseCategory, type IncomePart } from "@domain/finance"
import { moneyValue } from "@domain/money"
import { CURRENCIES as CURRENCY_CODES, type Currency } from "@domain/regions"
import { wibDay } from "@domain/wib"
import { Choice } from "@/components/choice"
import { useConfirm } from "@/components/confirm"
import { type Column, ListCard } from "@/components/data-list"
import { DateField } from "@/components/date-field"
import { FormDialog } from "@/components/form-dialog"
import { formValues, SelectField, TextField } from "@/components/form-fields"
import { CardsSkeleton, LoadError } from "@/components/loading"
import { RankedList } from "@/components/ranked-list"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { type ChartConfig, ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { useApi, useChange } from "@/lib/use-api"
import { useList } from "@/lib/use-list"
import { BILL_ITEM_LABEL, CatalogButton, EmptyList, Figure, FIGURES_GRID, formatPrice, REPORT_GRID, StaffOnly, useIsSuperAdmin } from "./admin-kit"

const currencySchema = z.enum(CURRENCY_CODES)
const monthSchema = z.object({ month: z.string(), orders: z.number(), income: z.number(), discount: z.number(), expense: z.number(), profit: z.number() })
const bookSchema = z.object({
  currency: currencySchema,
  months: z.array(monthSchema),
  parts: z.array(z.object({ code: z.enum([...BILL_ITEMS, "minimum", "discount", "credit", "unique", "plan"]), quantity: z.number(), amount: z.number() })),
  categories: z.array(z.object({ category: z.enum(EXPENSE_CATEGORIES), amount: z.number() })),
})
const expenseSchema = z.object({ id: z.number(), day: z.string(), category: z.enum(EXPENSE_CATEGORIES), note: z.string(), amount: z.number(), currency: currencySchema, partnerDiscountId: z.number().nullable() })
const financeSchema = z.object({ year: z.string(), years: z.array(z.string()), books: z.array(bookSchema), expenses: z.array(expenseSchema) })
type Book = z.infer<typeof bookSchema>
type Month = z.infer<typeof monthSchema>
type Expense = z.infer<typeof expenseSchema>

const CURRENCIES: readonly (readonly [Currency, string])[] = [
  ["IDR", "Rupiah"],
  ["USD", "Dolar"],
  ["MYR", "Ringgit"],
  ["INR", "Rupee"],
  ["KRW", "Won"],
  ["EUR", "Euro"],
]
const CATEGORY_LABEL: Record<ExpenseCategory, string> = { server: "Server", domain: "Domain", ads: "Iklan", fees: "Biaya pembayaran (Nyecan, Polar)", commission: "Komisi mitra", refund: "Pengembalian uang ke pelanggan", other: "Lainnya" }
const PART_LABEL: Record<IncomePart, string> = { ...BILL_ITEM_LABEL, unique: "Kode unik QRIS", plan: "Paket lama" }

/** Both pairs were checked for colour blindness against the card behind them. */
const CHART = {
  income: { label: "Pemasukan", theme: { light: "#ca0065", dark: "#e24d8b" } },
  expense: { label: "Pengeluaran", theme: { light: "#257de0", dark: "#338ced" } },
} satisfies ChartConfig
const seriesName = (key: unknown) => (key === "expense" ? CHART.expense.label : CHART.income.label)

const shortMonth = new Intl.DateTimeFormat("id-ID", { month: "short", timeZone: "UTC" })
const longMonth = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" })
const dayText = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeZone: "UTC" })
const compact = new Intl.NumberFormat("id-ID", { notation: "compact", maximumFractionDigits: 1 })
const number = new Intl.NumberFormat("id-ID")

const sumOf = (months: readonly Month[], key: Exclude<keyof Month, "month">) => months.reduce((total, month) => total + month[key], 0)

function MonthsChart({ book }: { book: Book }) {
  return (
    <ChartContainer config={CHART} className="aspect-auto h-64 w-full">
      <BarChart accessibilityLayer data={book.months} margin={{ left: 0, right: 0, top: 8 }} barGap={2}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} tickFormatter={(month: string) => shortMonth.format(new Date(month))} />
        <YAxis width={56} tickLine={false} axisLine={false} tickFormatter={(value: number) => compact.format(moneyValue(value, book.currency))} />
        <ReferenceLine y={0} />
        <ChartTooltip
          content={
            <ChartTooltipContent
              labelFormatter={(_, [bar]) => (bar ? longMonth.format(new Date(monthSchema.parse(bar.payload).month)) : null)}
              formatter={(value, key, item) => (
                <span className="flex w-full items-center gap-2">
                  <span aria-hidden="true" className="size-2.5 shrink-0 rounded-[2px]" style={{ background: item.color }} />
                  <span className="text-muted-foreground">{seriesName(key)}</span>
                  <span className="ms-auto ps-3 font-medium tabular-nums">{formatPrice(Number(value), book.currency)}</span>
                </span>
              )}
            />
          }
        />
        <ChartLegend itemSorter={null} content={<ChartLegendContent />} />
        <Bar dataKey="income" fill="var(--color-income)" radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />
        <Bar dataKey="expense" fill="var(--color-expense)" radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />
      </BarChart>
    </ChartContainer>
  )
}

function MonthsTable({ book }: { book: Book }) {
  const money = (amount: number) => formatPrice(amount, book.currency)
  return (
    <div className="overflow-hidden rounded-lg border">
      <Table>
        <TableHeader className="bg-muted/50">
          <TableRow className="hover:bg-transparent">
            <TableHead>Bulan</TableHead>
            <TableHead className="hidden text-end sm:table-cell">Pesanan</TableHead>
            <TableHead className="text-end">Pemasukan</TableHead>
            <TableHead className="hidden text-end sm:table-cell">Pengeluaran</TableHead>
            <TableHead className="text-end">Laba</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {book.months
            .filter(({ orders, expense }) => orders > 0 || expense > 0)
            .map(({ month, orders, income, expense, profit }) => (
              <TableRow key={month}>
                <TableCell>{longMonth.format(new Date(month))}</TableCell>
                <TableCell className="hidden text-end tabular-nums sm:table-cell">{number.format(orders)}</TableCell>
                <TableCell className="text-end tabular-nums">{money(income)}</TableCell>
                <TableCell className="hidden text-end tabular-nums sm:table-cell">{money(expense)}</TableCell>
                <TableCell className="text-end font-medium tabular-nums">{money(profit)}</TableCell>
              </TableRow>
            ))}
        </TableBody>
      </Table>
    </div>
  )
}

function BookReport({ book, year }: { book: Book; year: string }) {
  const money = (amount: number) => formatPrice(amount, book.currency)
  const orders = sumOf(book.months, "orders")
  const expense = sumOf(book.months, "expense")
  const isEmpty = orders === 0 && expense === 0
  return (
    <>
      <div className={FIGURES_GRID}>
        <Figure label="Pemasukan" value={money(sumOf(book.months, "income"))} note={`Dari ${number.format(orders)} pesanan lunas`} />
        <Figure label="Pengeluaran" value={money(expense)} note="Yang dicatat di bawah" />
        <Figure label="Laba" value={money(sumOf(book.months, "profit"))} note="Pemasukan dikurangi pengeluaran" />
        <Figure label="Diskon diberikan" value={money(sumOf(book.months, "discount"))} note="Sudah dipotong dari pemasukan" />
      </div>
      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Per bulan, {year}</h2>
          </CardTitle>
          <CardDescription>Dihitung pada hari uangnya masuk, menurut WIB.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {isEmpty ? (
            <p className="text-sm text-muted-foreground">Belum ada pemasukan atau pengeluaran dalam mata uang ini.</p>
          ) : (
            <>
              <MonthsChart book={book} />
              <MonthsTable book={book} />
            </>
          )}
        </CardContent>
      </Card>
      <div className={REPORT_GRID}>
        <RankedList
          title="Isi pemasukan"
          description="Jumlahnya sama dengan pemasukan di atas."
          rows={book.parts.map(({ code, quantity, amount }) => ({ name: PART_LABEL[code], value: amount, text: money(amount), ...(amount > 0 && code !== "unique" ? { note: `${number.format(quantity)}×` } : {}) }))}
          empty="Belum ada pemasukan."
        />
        <RankedList title="Isi pengeluaran" rows={[...book.categories].sort((a, b) => b.amount - a.amount).map(({ category, amount }) => ({ name: CATEGORY_LABEL[category], value: amount, text: money(amount) }))} empty="Belum ada pengeluaran." />
      </div>
    </>
  )
}

/** Dollars are typed as dollars and kept as cents. */
const bodyOf = (form: HTMLFormElement) => {
  const { day, category, note, amount, currency } = formValues(form)
  return { day, category, note, currency, amount: Math.round(Number(amount) / moneyValue(1, currencySchema.parse(currency))) }
}

function ExpenseFields({ expense, currency }: { expense?: Expense; currency: Currency }) {
  const [chosen, setChosen] = useState<Currency>(expense?.currency ?? currency)
  const smallest = moneyValue(1, chosen)
  return (
    <>
      <DateField label="Tanggal" name="day" required defaultValue={expense?.day ?? wibDay(new Date().toISOString())} />
      <SelectField label="Kategori" name="category" options={EXPENSE_CATEGORIES.map((category) => [category, CATEGORY_LABEL[category]] as const)} defaultValue={expense?.category ?? "server"} />
      <SelectField label="Mata uang" name="currency" options={CURRENCIES} value={chosen} onValueChange={(next) => setChosen(currencySchema.parse(next))} />
      <TextField label={`Jumlah (${chosen})`} name="amount" type="number" inputMode="decimal" min={smallest} step={smallest} required defaultValue={expense ? moneyValue(expense.amount, expense.currency) : ""} />
      <TextField label="Catatan (boleh kosong)" name="note" maxLength={200} autoComplete="off" defaultValue={expense?.note} />
    </>
  )
}

type Reload = { reload: () => Promise<void> }

function AddExpense({ currency, reload }: { currency: Currency } & Reload) {
  const { send } = useChange(reload)
  return (
    <FormDialog title="Catat pengeluaran" description="Uang yang dikembalikan ke pelanggan juga dicatat di sini." submitLabel="Simpan" trigger={<Button>Catat pengeluaran</Button>} onSave={(form) => send("/admin/finance/expenses", { body: bodyOf(form) })}>
      <ExpenseFields currency={currency} />
    </FormDialog>
  )
}

const nameOf = ({ category, note }: Expense) => note || CATEGORY_LABEL[category]

function EditExpense({ expense, reload, onClose }: { expense: Expense; onClose: () => void } & Reload) {
  const { send } = useChange(reload)
  const confirm = useConfirm()
  const remove = () =>
    confirm({ title: "Hapus pengeluaran ini?", description: `${nameOf(expense)}, ${formatPrice(expense.amount, expense.currency)}`, action: "Hapus", onConfirm: async () => {
      const done = await send(`/admin/finance/expenses/${expense.id}`, { method: "DELETE", done: "ok_deleted" })
      if (done) onClose()
      return done
    } })
  return (
    <FormDialog title="Ubah pengeluaran" submitLabel="Simpan" onSave={(form) => send(`/admin/finance/expenses/${expense.id}`, { method: "PUT", body: { ...bodyOf(form), partnerDiscountId: formValues(form).category === "commission" ? expense.partnerDiscountId : null } })} onClose={onClose}>
      <ExpenseFields expense={expense} currency={expense.currency} />
      <Button type="button" variant="outline" className="self-start" onClick={remove}>
        Hapus pengeluaran
      </Button>
    </FormDialog>
  )
}

const COLUMNS: Column[] = [
  { label: "Tanggal", by: "day" },
  { label: "Untuk apa", className: "hidden sm:table-cell" },
  { label: "Jumlah", className: "text-end" },
  { label: "Aksi", className: "text-end" },
]
const SORTS = { day: ({ day }: Expense) => day }

function ExpensesTable({ expenses, year, currency, reload }: { expenses: Expense[]; year: string; currency: Currency } & Reload) {
  const [open, setOpen] = useState<Expense | null>(null)
  const list = useList(expenses, { match: (expense, query) => `${expense.note} ${CATEGORY_LABEL[expense.category]}`.toLowerCase().includes(query), sorts: SORTS })
  return (
    <>
      <ListCard
        title={`Pengeluaran ${year}`}
        description="Semua mata uang. Diisi sendiri, juga potongan Nyecan dan Polar."
        action={<AddExpense currency={currency} reload={reload} />}
        list={list}
        searchLabel="Cari pengeluaran"
        columns={COLUMNS}
        data={expenses}
        error={null}
        onRetry={reload}
        empty={<EmptyList text="Belum ada pengeluaran yang dicatat." />}
        row={(expense) => (
          <TableRow key={expense.id}>
            <TableCell className="whitespace-normal">
              {dayText.format(new Date(expense.day))}
              <span className="block text-muted-foreground [overflow-wrap:anywhere] sm:hidden">{nameOf(expense)}</span>
            </TableCell>
            <TableCell className="hidden whitespace-normal [overflow-wrap:anywhere] sm:table-cell">
              <span className="block font-medium">{CATEGORY_LABEL[expense.category]}</span>
              {expense.note && <span className="block text-muted-foreground">{expense.note}</span>}
            </TableCell>
            <TableCell className="text-end tabular-nums">{formatPrice(expense.amount, expense.currency)}</TableCell>
            <TableCell className="text-end">
              <CatalogButton name={nameOf(expense)} onClick={() => setOpen(expense)} />
            </TableCell>
          </TableRow>
        )}
      />
      {open && <EditExpense expense={open} reload={reload} onClose={() => setOpen(null)} />}
    </>
  )
}

function Finance() {
  const [year, setYear] = useState(() => wibDay(new Date().toISOString()).slice(0, 4))
  const [currency, setCurrency] = useState<Currency>("IDR")
  const { data, error, reload } = useApi(`/admin/finance?year=${year}`, financeSchema)
  if (!data) return error ? <LoadError error={error} onRetry={reload} /> : <CardsSkeleton />
  const book = data.books.find((each) => each.currency === currency)
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <ToggleGroup variant="outline" className="flex-wrap" aria-label="Mata uang" value={[currency]} onValueChange={([next]) => next && setCurrency(currencySchema.parse(next))}>
          {CURRENCIES.map(([value, label]) => (
            <ToggleGroupItem key={value} value={value}>
              {label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <Choice aria-label="Tahun" value={year} onValueChange={setYear} options={data.years.map((each) => [each, each] as const)} />
        <Button variant="outline" className="sm:ms-auto" render={<a href={`/api/v1/admin/finance/book.csv?year=${year}`} download />}>
          <DownloadIcon data-icon="inline-start" />
          Unduh buku kas
        </Button>
      </div>
      {book && <BookReport book={book} year={data.year} />}
      <ExpensesTable expenses={data.expenses} year={data.year} currency={currency} reload={reload} />
    </div>
  )
}

export function AdminFinanceScreen() {
  const isSuperAdmin = useIsSuperAdmin()
  return <StaffOnly>{isSuperAdmin ? <Finance /> : <EmptyList text="Hanya super admin yang bisa melihat keuangan." />}</StaffOnly>
}
