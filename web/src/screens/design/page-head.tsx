import { ChevronDownIcon, ChevronUpIcon, CopyIcon, PlusIcon, Trash2Icon, type LucideIcon } from "lucide-react"
import { MAX_SHEETS } from "@domain/design/model"
import { addSheet, copySheet, moveSheet, removeSheet } from "@domain/design/sheets"
import { Button } from "@/components/ui/button"
import { t } from "./texts"
import type { Editor } from "./use-editor"

/** Above each sheet: which one it is, and what can be done with it. */
export function PageHead({ editor, index, onAdded }: { editor: Editor; index: number; onAdded: () => void }) {
  const { turn, card: { sheets } } = editor
  const isFull = sheets.length >= MAX_SHEETS
  const page = t.page(index + 1)
  const button = (label: string, Icon: LucideIcon, disabled: boolean, run: () => void) => (
    <Button size="icon-sm" variant="ghost" className="max-lg:size-8" aria-label={`${label}: ${page}`} title={label} disabled={disabled} onClick={run}><Icon /></Button>
  )
  return (
    <div className="flex h-10 w-full min-w-max items-center justify-between gap-2" dir={document.documentElement.dir} onPointerDown={(event) => event.stopPropagation()}>
      <span className="text-sm font-medium">{page}</span>
      <span className="flex">
        {sheets.length > 1 && button(t.pageEarlier, ChevronUpIcon, index === 0, () => turn((card) => moveSheet(card, index, index - 1)))}
        {sheets.length > 1 && button(t.pageLater, ChevronDownIcon, index === sheets.length - 1, () => turn((card) => moveSheet(card, index, index + 1)))}
        {button(isFull ? t.pagesFull : t.duplicate, CopyIcon, isFull, () => turn((card) => copySheet(card, index)))}
        {sheets.length > 1 && button(t.delete, Trash2Icon, false, () => turn((card) => removeSheet(card, index)))}
        {button(isFull ? t.pagesFull : t.addPage, PlusIcon, isFull, () => {
          turn((card) => addSheet(card, index))
          onAdded()
        })}
      </span>
    </div>
  )
}
