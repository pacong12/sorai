import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon, ChevronLeftIcon, ChevronRightIcon, EllipsisIcon, SearchIcon } from "lucide-react"
import type { ReactNode } from "react"
import type { Option } from "@/components/form-fields"
import { LoadError, TableSkeleton } from "@/components/loading"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { m } from "@/lib/i18n"
import { PAGE_SIZES, type List } from "@/lib/use-list"

type Filter = { label: string; options: readonly Option[] }
type ToolbarProps<T> = { list: List<T>; searchLabel: string; filter?: Filter | undefined }

export function ListToolbar<T>({ list, searchLabel, filter }: ToolbarProps<T>) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <InputGroup className="min-w-0 flex-1 basis-56 sm:max-w-sm">
        <InputGroupAddon>
          <SearchIcon />
        </InputGroupAddon>
        <InputGroupInput type="search" aria-label={searchLabel} placeholder={searchLabel} maxLength={80} value={list.query} onChange={(event) => list.setQuery(event.target.value)} />
      </InputGroup>
      {filter && (
        <NativeSelect aria-label={filter.label} value={list.filterValue} onChange={(event) => list.setFilterValue(event.target.value)}>
          <NativeSelectOption value="">{`${filter.label}: ${m.all}`}</NativeSelectOption>
          {filter.options.map(([value, label]) => (
            <NativeSelectOption key={value} value={value}>
              {label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      )}
    </div>
  )
}

export function ListFooter<T>({ list }: { list: List<T> }) {
  if (list.total === 0) return null
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm text-muted-foreground">
      <p aria-live="polite">{m.showing(list.from, list.to, list.total)}</p>
      <div className="flex items-center gap-2">
        {list.total > PAGE_SIZES[0] && (
          <NativeSelect size="sm" aria-label={m.rowsPerPage} title={m.rowsPerPage} value={list.size} onChange={(event) => list.setSize(Number(event.target.value))}>
            {PAGE_SIZES.map((size) => (
              <NativeSelectOption key={size} value={size}>
                {size}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        )}
        {list.pages > 1 && (
          <>
            <Button size="icon-sm" variant="outline" aria-label={m.previousPage} disabled={list.page === 1} onClick={() => list.setPage(list.page - 1)}>
              <ChevronLeftIcon className="rtl:rotate-180" />
            </Button>
            <span className="tabular-nums">
              {list.page} / {list.pages}
            </span>
            <Button size="icon-sm" variant="outline" aria-label={m.nextPage} disabled={list.page === list.pages} onClick={() => list.setPage(list.page + 1)}>
              <ChevronRightIcon className="rtl:rotate-180" />
            </Button>
          </>
        )}
      </div>
    </div>
  )
}

/** `by` names one of the list's sorts; `className` can hide a column on phones. */
export type Column = { label: string; by?: string; className?: string }

function HeadCell<T>({ column, list }: { column: Column; list: List<T> }) {
  const { by, label, className } = column
  if (!by) return <TableHead className={className}>{label}</TableHead>
  const direction = list.sort?.by === by ? (list.sort.descending ? "descending" : "ascending") : "none"
  const Icon = { none: ArrowUpDownIcon, ascending: ArrowUpIcon, descending: ArrowDownIcon }[direction]
  return (
    <TableHead className={className} aria-sort={direction}>
      <Button size="sm" variant="ghost" className="-ms-2.5 text-sm" onClick={() => list.toggleSort(by)}>
        {label}
        <Icon data-icon="inline-end" className="text-muted-foreground" />
      </Button>
    </TableHead>
  )
}

type ListCardProps<T> = ToolbarProps<T> & {
  title: string
  description?: ReactNode
  action?: ReactNode
  columns: readonly Column[]
  /** null until the rows arrive. */
  data: unknown
  error: string | null
  onRetry: () => Promise<void>
  /** Shown instead of the table while there are no rows at all. Leave out when the server searches: the search box must stay. */
  empty?: ReactNode
  row: (row: T) => ReactNode
}

/** One list screen: heading and actions, search and filter, sortable table, paging. */
export function ListCard<T>({ title, description, action, list, searchLabel, filter, columns, data, error, onRetry, empty, row }: ListCardProps<T>) {
  const isEmpty = empty !== undefined && data !== null && list.count === 0 && !list.query
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{title}</h2>
        </CardTitle>
        {description && <CardDescription className="max-sm:col-span-full">{description}</CardDescription>}
        {action && <CardAction className="flex flex-wrap justify-end gap-2 max-sm:col-span-full max-sm:col-start-1 max-sm:row-start-3 max-sm:mt-2 max-sm:justify-start max-sm:justify-self-start">{action}</CardAction>}
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {data === null && error ? (
          <LoadError error={error} onRetry={onRetry} />
        ) : isEmpty ? (
          empty
        ) : (
          <>
            <ListToolbar list={list} searchLabel={searchLabel} filter={filter} />
            <div className="overflow-hidden rounded-lg border">
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow className="hover:bg-transparent">
                    {columns.map((column) => (
                      <HeadCell key={column.label} column={column} list={list} />
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data === null && <TableSkeleton columns={columns.map((column) => column.className)} />}
                  {data !== null && list.total === 0 && (
                    <TableRow className="hover:bg-transparent">
                      <TableCell colSpan={columns.length} className="py-10 text-center text-muted-foreground">
                        {m.noMatch}
                      </TableCell>
                    </TableRow>
                  )}
                  {list.shown.map(row)}
                </TableBody>
              </Table>
            </div>
            <ListFooter list={list} />
          </>
        )}
      </CardContent>
    </Card>
  )
}

/** The "…" button at the end of a row; `children` are DropdownMenuItems. */
export function RowMenu({ name, children }: { name: string; children: ReactNode }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button size="icon-sm" variant="ghost" aria-label={`${m.actions}: ${name}`} />}>
        <EllipsisIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto min-w-44">
        {children}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
