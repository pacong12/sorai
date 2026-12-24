import type { ReactNode } from "react"
import { Alert, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { TableCell, TableRow } from "@/components/ui/table"
import { m, messageText } from "@/lib/i18n"

const range = (count: number) => Array.from({ length: count }, (_, index) => index)

/** Screen readers hear one "Loading…"; the grey shapes are decoration. */
function Loading({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div role="status" className={className}>
      <span className="sr-only">{m.loading}</span>
      {children}
    </div>
  )
}

function CardSkeleton() {
  return (
    <Card aria-hidden="true">
      <CardHeader>
        <Skeleton className="h-5 w-40 max-w-full" />
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        {range(3).map((row) => (
          <div key={row} className="flex items-center justify-between gap-4">
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <Skeleton className="h-4 w-48 max-w-full" />
              <Skeleton className="h-3.5 w-72 max-w-full" />
            </div>
            <Skeleton className="h-7 w-16 shrink-0" />
          </div>
        ))}
      </CardContent>
    </Card>
  )
}

export function CardsSkeleton({ count = 2 }: { count?: number }) {
  return (
    <Loading className="flex w-full flex-col gap-6">
      {range(count).map((card) => (
        <CardSkeleton key={card} />
      ))}
    </Loading>
  )
}

/** One page before its data arrives: title, buttons, tabs and cards. */
export function PageSkeleton() {
  return (
    <div className="flex w-full flex-col gap-6">
      <div aria-hidden="true" className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-2">
          <Skeleton className="h-6 w-56 max-w-full" />
          <Skeleton className="h-4 w-28" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-8 w-20" />
          <Skeleton className="h-8 w-28" />
        </div>
      </div>
      <div aria-hidden="true" className="flex gap-6 overflow-hidden border-b pb-3">
        {range(5).map((tab) => (
          <Skeleton key={tab} className="h-5 w-16 shrink-0" />
        ))}
      </div>
      <CardsSkeleton />
    </div>
  )
}

/** Rows for a table whose header is already there; each column brings its own classes, such as `hidden`. */
export function TableSkeleton({ columns, rows = 5 }: { columns: readonly (string | undefined)[]; rows?: number }) {
  return range(rows).map((row) => (
    <TableRow key={row}>
      {columns.map((className, column) => (
        <TableCell key={column} className={className}>
          {row === 0 && column === 0 && (
            <span role="status" className="sr-only">
              {m.loading}
            </span>
          )}
          <Skeleton className={column === 0 ? "h-9 w-40" : "h-4 w-20"} />
        </TableCell>
      ))}
    </TableRow>
  ))
}

/** The whole dashboard before the session is known, in the same places as the real sidebar and header. */
export function ShellSkeleton() {
  return (
    <div className="flex min-h-svh w-full">
      <div aria-hidden="true" className="hidden w-64 shrink-0 flex-col gap-4 border-e bg-sidebar p-4 md:flex">
        <Skeleton className="h-8 w-28" />
        <div className="mt-4 flex flex-col gap-3">
          {range(3).map((item) => (
            <Skeleton key={item} className="h-5 w-40" />
          ))}
        </div>
        <Skeleton className="mt-auto h-10 w-full" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div aria-hidden="true" className="flex h-14 items-center justify-between border-b px-4 lg:px-6">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-6 w-16" />
        </div>
        <div className="p-4 lg:p-6">
          <CardsSkeleton />
        </div>
      </div>
    </div>
  )
}

/** Replaces a skeleton when the data could not be loaded, so it does not pulse forever. */
export function LoadError({ error, onRetry }: { error: string; onRetry: () => Promise<void> }) {
  return (
    <div className="flex flex-col items-start gap-3">
      <Alert variant="destructive">
        <AlertTitle>{messageText(error)}</AlertTitle>
      </Alert>
      <Button variant="outline" onClick={() => void onRetry()}>
        {m.retry}
      </Button>
    </div>
  )
}
