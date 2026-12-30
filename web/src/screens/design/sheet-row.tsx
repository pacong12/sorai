import { PlusIcon } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { cn } from "cn"
import { MAX_SHEETS, type Names, sizeOf } from "@domain/design/model"
import { addSheet, moveSheet } from "@domain/design/sheets"
import { Button } from "@/components/ui/button"
import { SheetDrawing } from "./drawing"
import { t } from "./texts"
import type { Editor } from "./use-editor"

/** The sheets of the card in the order a guest goes through them. Drag one to move it. */
export function SheetRow({ editor, names, onAdded }: { editor: Editor; names: Names; onAdded: () => void }) {
  const { card, view, see, turn } = editor
  const row = useRef<HTMLOListElement>(null)
  const dragged = useRef<number | null>(null)
  const [over, setOver] = useState<number | null>(null)
  const isFull = card.sheets.length >= MAX_SHEETS
  const inView = card.sheets[view]?.id
  useEffect(() => {
    row.current?.querySelector("[aria-current]")?.scrollIntoView({ block: "nearest", inline: "nearest" })
  }, [inView])
  return (
    <nav aria-label={t.pages} className="flex items-center gap-2 border-t bg-background px-3 py-2">
      <ol ref={row} className="flex min-w-0 items-center gap-2 overflow-x-auto p-1">
        {card.sheets.map((sheet, index) => (
          <li key={sheet.id} className={cn("relative shrink-0 rounded-md", over === index && dragged.current !== index && "outline-2 outline-offset-4 outline-primary outline-dashed")}
            draggable
            onDragStart={(event) => {
              dragged.current = index
              event.dataTransfer.effectAllowed = "move"
              event.dataTransfer.setData("text/plain", t.page(index + 1))
            }}
            onDragOver={(event) => {
              if (dragged.current === null) return
              event.preventDefault()
              setOver(index)
            }}
            onDrop={(event) => {
              event.preventDefault()
              const from = dragged.current
              if (from !== null) turn((current) => moveSheet(current, from, index))
            }}
            onDragEnd={() => {
              dragged.current = null
              setOver(null)
            }}>
            <Button variant="ghost" aria-label={t.page(index + 1)} aria-current={index === view ? "true" : undefined} onClick={() => see(index)}
              className={cn("block h-auto w-10 overflow-hidden rounded-md p-0 ring-1 ring-border lg:w-12", index === view && "ring-2 ring-primary")}>
              <span aria-hidden="true" className="pointer-events-none block"><SheetDrawing sheet={sheet} size={sizeOf(card, sheet)} names={names} /></span>
            </Button>
            <span aria-hidden="true" className="pointer-events-none absolute start-0.5 bottom-0.5 rounded-sm bg-background/85 px-1 text-[0.6875rem] leading-4 tabular-nums">{index + 1}</span>
          </li>
        ))}
      </ol>
      <Button size="icon-lg" variant="outline" className="shrink-0" aria-label={isFull ? t.pagesFull : t.addPage} title={isFull ? t.pagesFull : t.addPage} disabled={isFull}
        onClick={() => {
          turn(addSheet)
          onAdded()
        }}>
        <PlusIcon />
      </Button>
      <p className="min-w-0 truncate text-xs text-muted-foreground max-lg:hidden">{t.flowHints[card.flow]}</p>
    </nav>
  )
}
