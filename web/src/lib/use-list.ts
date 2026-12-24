import { useEffect, useState } from "react"
import { locale } from "@/lib/i18n"

export const PAGE_SIZES = [10, 25, 50] as const

type Options<T> = {
  /** Whether a row fits the search text, which arrives trimmed and in lower case. Leave out when the server searches. */
  match?: (row: T, query: string) => boolean
  filter?: (row: T, value: string) => boolean
  sorts?: Record<string, (row: T) => string | number>
  /** Holds the search text outside the list when the server does the searching. */
  search?: readonly [value: string, set: (value: string) => void]
}

const compare = (a: string | number, b: string | number) => (typeof a === "number" && typeof b === "number" ? a - b : String(a).localeCompare(String(b), locale, { numeric: true }))

/** Search, filter, sort and paging over rows that are already in the browser. */
export function useList<T>(rows: readonly T[], { match, filter, sorts = {}, search }: Options<T>) {
  const ownSearch = useState("")
  const [query, setQuery] = search ?? ownSearch
  const [filterValue, setFilterValue] = useState("")
  const [size, setSize] = useState<number>(PAGE_SIZES[0])
  const [page, setPage] = useState(1)
  const [sort, setSort] = useState<{ by: string; descending: boolean } | null>(null)

  const text = query.trim().toLowerCase()
  const found = rows.filter((row) => (!match || !text || match(row, text)) && (!filter || !filterValue || filter(row, filterValue)))
  const key = sort && sorts[sort.by]
  if (key) found.sort((a, b) => compare(key(a), key(b)) * (sort.descending ? -1 : 1))

  const pages = Math.max(1, Math.ceil(found.length / size))
  // Deleting the last row of the last page must not leave an empty page behind.
  const current = Math.min(page, pages)
  const start = (current - 1) * size
  const fromFirstPage =
    <V>(set: (value: V) => void) =>
    (value: V) => {
      set(value)
      setPage(1)
    }
  return {
    shown: found.slice(start, start + size),
    count: rows.length,
    total: found.length,
    from: found.length === 0 ? 0 : start + 1,
    to: Math.min(start + size, found.length),
    query,
    setQuery: fromFirstPage(setQuery),
    filterValue,
    setFilterValue: fromFirstPage(setFilterValue),
    size,
    setSize: fromFirstPage(setSize),
    page: current,
    pages,
    setPage,
    sort,
    toggleSort: (by: string) => setSort((now) => ({ by, descending: now?.by === by && !now.descending })),
  }
}
export type List<T> = ReturnType<typeof useList<T>>

/** The value once it has stopped changing, so typing does not send a request per letter. */
export function useSettled(value: string, delayMs = 300): string {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delayMs)
    return () => clearTimeout(timer)
  }, [value, delayMs])
  return settled
}
