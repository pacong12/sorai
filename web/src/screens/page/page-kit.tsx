import { useState, type ReactElement, type ReactNode } from "react"
import { useOutletContext } from "react-router"
import { z } from "zod"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { m, messageText } from "@/lib/i18n"

const pageSchema = z.object({
  id: z.number(),
  slug: z.string(),
  kind: z.enum(["invitation", "card"]),
  occasion: z.string(),
  status: z.enum(["draft", "published", "archived", "suspended"]),
  title: z.string(),
  senderName: z.string(),
  message: z.string(),
  openingText: z.string(),
  closingText: z.string(),
  allowWishes: z.boolean(),
  locale: z.string(),
  lockVersion: z.number(),
  templateId: z.number(),
  suspendedReason: z.string().nullable(),
  publicUrl: z.string(),
})
const personSchema = z.object({
  id: z.number(),
  role: z.enum(["groom", "bride", "celebrant", "child", "host", "sender", "partner", "graduate"]),
  fullName: z.string(),
  nickname: z.string().nullable(),
  parentsText: z.string().nullable(),
  age: z.number().nullable(),
})
const eventSchema = z.object({
  id: z.number(),
  title: z.string(),
  startsAt: z.string(),
  endsAt: z.string().nullable(),
  timezone: z.string(),
  venueName: z.string(),
  address: z.string(),
  mapsUrl: z.string().nullable(),
  dressCode: z.string().nullable(),
})
const giftSchema = z.object({ id: z.number(), kind: z.enum(["bank", "ewallet", "address"]), provider: z.string(), accountNumber: z.string(), holderName: z.string() })
const storySchema = z.object({ id: z.number(), title: z.string(), happenedOn: z.string().nullable(), body: z.string() })

export const pageDataSchema = z.object({
  page: pageSchema,
  content: z.object({ people: z.array(personSchema), events: z.array(eventSchema), gifts: z.array(giftSchema), stories: z.array(storySchema) }),
  blockers: z.array(z.string()),
  photos: z.array(z.object({ id: z.number(), kind: z.enum(["cover", "person", "gallery"]), personId: z.number().nullable(), storageKey: z.string() })),
  musicTrackId: z.number().nullable(),
  allowance: z.object({ used: z.number(), max: z.number(), hasMusic: z.boolean() }),
  tracks: z.array(z.object({ id: z.number(), title: z.string(), artist: z.string() })),
  templates: z.array(z.object({ id: z.number(), name: z.string(), tier: z.enum(["free", "basic", "premium"]), theme: z.string(), allowed: z.boolean() })),
})
export type PageData = z.infer<typeof pageDataSchema>
export type Page = PageData["page"]

export type PageContext = { data: PageData; reload: () => Promise<void>; base: string }
/** The page this tab belongs to, loaded once by PageLayout. */
export const usePage = () => useOutletContext<PageContext>()

type SectionProps = { title: string; description?: ReactNode; action?: ReactNode; children?: ReactNode }

export function Section({ title, description, action, children }: SectionProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{title}</h2>
        </CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
        {action && <CardAction>{action}</CardAction>}
      </CardHeader>
      {children && <CardContent className="flex flex-col gap-4">{children}</CardContent>}
    </Card>
  )
}

export function Rows({ children }: { children: ReactNode }) {
  return <ul className="divide-y">{children}</ul>
}

type RowProps = { title: string; detail?: ReactNode; badges?: ReactNode; actions?: ReactNode }

export function Row({ title, detail, badges, actions }: RowProps) {
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3 first:pt-0 last:pb-0">
      <div className="min-w-0 flex-1 basis-48">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium [overflow-wrap:anywhere]">{title}</span>
          {badges}
        </div>
        {detail && <p className="text-sm text-muted-foreground [overflow-wrap:anywhere]">{detail}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </li>
  )
}

export function Hint({ children }: { children: ReactNode }) {
  return <p className="text-sm text-muted-foreground">{children}</p>
}

export function Stats({ items }: { items: readonly (readonly [label: string, value: number])[] }) {
  return (
    <dl className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,8rem),1fr))] gap-3">
      {items.map(([label, value]) => (
        <div key={label} className="flex flex-col-reverse rounded-lg border p-3">
          <dt className="text-sm text-muted-foreground">{label}</dt>
          <dd className="text-2xl font-semibold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

/** What a tab shows until its own data arrives. */
export function TabState({ error, onRetry }: { error: string | null; onRetry: () => Promise<void> }) {
  if (!error) return <Hint>{m.loading}</Hint>
  return (
    <div role="alert" className="flex flex-col items-start gap-3">
      <p>{messageText(error)}</p>
      <Button variant="outline" onClick={() => void onRetry()}>
        {m.retry}
      </Button>
    </div>
  )
}

export function ConfirmDelete({ name, trigger, onConfirm }: { name: string; trigger: ReactElement; onConfirm: () => Promise<boolean> }) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const confirm = async () => {
    setBusy(true)
    const done = await onConfirm()
    setBusy(false)
    if (done) setOpen(false)
  }
  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger render={trigger} />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="[overflow-wrap:anywhere]">{m.deleteTitle(name)}</AlertDialogTitle>
          <AlertDialogDescription>{m.deleteIntro}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{m.cancel}</AlertDialogCancel>
          <AlertDialogAction variant="destructive" disabled={busy} onClick={() => void confirm()}>
            {m.delete}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
