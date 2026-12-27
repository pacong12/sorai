import type { ReactNode } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export type Ranked = { name: string; value: number; text: string; note?: string }

/** Names with their amounts, each with a bar as long as its share of the largest. */
export function RankedList({ title, description, rows, empty, of }: { title: string; description?: ReactNode; rows: readonly Ranked[]; empty: string; /** What a full bar stands for; the largest row when left out. */ of?: number }) {
  const full = of ?? Math.max(0, ...rows.map(({ value }) => value))
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{title}</h2>
        </CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">{empty}</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {rows.map(({ name, value, text, note }) => (
              <li key={name} className="flex flex-col gap-1.5 text-sm">
                <span className="flex items-baseline justify-between gap-3">
                  <span className="min-w-0 [overflow-wrap:anywhere]">{name}</span>
                  <span className="shrink-0 tabular-nums">
                    {note && <span className="me-2 text-muted-foreground">{note}</span>}
                    <span className="font-medium">{text}</span>
                  </span>
                </span>
                <span aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <span className="block h-full rounded-full bg-primary" style={{ width: `${full > 0 ? Math.min(100, Math.max(0, (value / full) * 100)) : 0}%` }} />
                </span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
