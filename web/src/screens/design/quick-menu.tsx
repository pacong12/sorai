import { ContextMenuContent, ContextMenuItem, ContextMenuSeparator, ContextMenuShortcut } from "@/components/ui/context-menu"
import { t } from "./texts"

export const IS_MAC = /mac|iphone|ipad/i.test(navigator.platform)
const key = (letter: string, alt = false) => (IS_MAC ? `${alt ? "⌥" : ""}⌘${letter}` : `Ctrl+${alt ? "Alt+" : ""}${letter}`)

export type QuickActions = {
  /** null = nothing to do it with right now. */
  copy: (() => void) | null
  paste: (() => void) | null
  duplicate: (() => void) | null
  copyStyle: (() => void) | null
  pasteStyle: (() => void) | null
  lock: (() => void) | null
  isLocked: boolean
  front: (() => void) | null
  back: (() => void) | null
  remove: (() => void) | null
}

/** What a right click, or a finger held still, offers for what is picked. */
export function QuickMenu({ actions }: { actions: QuickActions }) {
  const item = (name: string, run: (() => void) | null, shortcut?: string) => (
    <ContextMenuItem disabled={!run} variant={name === t.delete ? "destructive" : "default"} onClick={() => run?.()}>
      {name}
      {shortcut && <ContextMenuShortcut className="max-lg:hidden"><bdi dir="ltr">{shortcut}</bdi></ContextMenuShortcut>}
    </ContextMenuItem>
  )
  return (
    <ContextMenuContent className="min-w-52">
      {item(t.copy, actions.copy, key("C"))}
      {item(t.paste, actions.paste, key("V"))}
      {item(t.duplicate, actions.duplicate, key("D"))}
      <ContextMenuSeparator />
      {item(t.copyStyle, actions.copyStyle, key("C", true))}
      {item(t.pasteStyle, actions.pasteStyle, key("V", true))}
      <ContextMenuSeparator />
      {item(actions.isLocked ? t.unlock : t.lock, actions.lock)}
      {item(t.order.front, actions.front)}
      {item(t.order.back, actions.back)}
      <ContextMenuSeparator />
      {item(t.delete, actions.remove, IS_MAC ? "⌫" : "Del")}
    </ContextMenuContent>
  )
}
