import { GALLERY_LAYOUTS } from "@domain/gallery"
import { Children, createContext, Fragment, use, type ReactNode } from "react"
import { useOutletContext } from "react-router"
import { z } from "zod"
import { BILL_ITEMS, type BillItem, EXTRAS } from "@domain/billing"
import { NAME_FONT_CODES } from "@domain/name-fonts"
import { PAGE_FORMATS } from "@domain/page-formats"
import { PAGE_THEME_NAMES, TEMPLATE_TIERS } from "@domain/themes"
import { billLineSchema, currencySchema } from "@/components/bill-lines"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemSeparator, ItemTitle } from "@/components/ui/item"
import { CardsSkeleton, LoadError } from "@/components/loading"

const PRICE_FIELDS = Object.fromEntries(BILL_ITEMS.map((code) => [code, z.number()])) as Record<BillItem, z.ZodNumber>
export const pricesSchema = z.object({ ...PRICE_FIELDS, currency: currencySchema })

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
  rsvpDeadline: z.string().nullable(),
  askFoodNote: z.boolean(),
  details: z.record(z.string(), z.string()),
  hiddenParts: z.array(z.string()),
  galleryLayout: z.enum(GALLERY_LAYOUTS),
  youtubeId: z.string().nullable(),
  nameFont: z.enum(NAME_FONT_CODES),
  /** One of the theme's colors; empty for its own. */
  tint: z.string(),
  extras: z.array(z.enum(EXTRAS)),
  format: z.enum(PAGE_FORMATS),
  lockVersion: z.number(),
  templateId: z.number(),
  suspendedReason: z.string().nullable(),
  publishedAt: z.string().nullable(),
  publicUrl: z.string(),
  opensAt: z.string().nullable(),
  opensZone: z.string().nullable(),
  sendTo: z.string().nullable(),
  mailedAt: z.string().nullable(),
  /** The answer itself never comes back from the server. */
  isLocked: z.boolean(),
  lockQuestion: z.string().nullable(),
  /** Where others write on the card; null = closed. */
  signUrl: z.string().nullable(),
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
  latitude: z.number().nullable(),
  longitude: z.number().nullable(),
  dressCode: z.string().nullable(),
  note: z.string().nullable(),
  isPrivate: z.boolean(),
})
const giftSchema = z.object({ id: z.number(), kind: z.enum(["bank", "ewallet", "address", "link"]), provider: z.string(), accountNumber: z.string(), holderName: z.string() })
const storySchema = z.object({ id: z.number(), title: z.string(), happenedOn: z.string().nullable(), body: z.string() })

export const pageDataSchema = z.object({
  page: pageSchema,
  /** T-114: only the owner publishes and pays. */
  isOwner: z.boolean(),
  content: z.object({ people: z.array(personSchema), events: z.array(eventSchema), gifts: z.array(giftSchema), stories: z.array(storySchema), numbers: z.array(z.object({ id: z.number(), value: z.string(), label: z.string() })) }),
  blockers: z.array(z.string()),
  photos: z.array(z.object({ id: z.number(), kind: z.enum(["cover", "person", "gallery"]), personId: z.number().nullable(), storageKey: z.string() })),
  /** T-113: the uploaded one. */
  video: z.object({ storageKey: z.string(), width: z.number(), height: z.number() }).nullable(),
  canUploadVideo: z.boolean(),
  /** The sender's own recording. */
  voiceKey: z.string().nullable(),
  mailState: z.enum(["waiting", "sent", "failed"]).nullable(),
  musicTrackId: z.number().nullable(),
  /** What the page still has to pay for. */
  bill: z.object({ lines: z.array(billLineSchema), totalAmount: z.number(), currency: currencySchema }),
  prices: pricesSchema,
  normalPrices: pricesSchema,
  /** T-133: the package is paid, chosen, or used because buying apart costs more. Its parts then have price 0. */
  bundle: z.enum(["paid", "chosen", "cheaper"]).nullable(),
  /** What is taken off now: the owner's code, or a sale. */
  discount: z.object({ code: z.string(), percent: z.number(), lastDay: z.string(), isPublic: z.boolean() }).nullable(),
  tracks: z.array(z.object({ id: z.number(), title: z.string(), artist: z.string(), storageKey: z.string(), isOwn: z.boolean() })),
  templates: z.array(z.object({ id: z.number(), name: z.string(), tier: z.enum(TEMPLATE_TIERS), theme: z.enum(PAGE_THEME_NAMES), suits: z.boolean() })),
  /** Example texts in the language of the page. */
  starter: z.object({ opening: z.string(), closing: z.string(), message: z.string(), events: z.array(z.string()) }),
})
export type PageData = z.infer<typeof pageDataSchema>
export type Page = PageData["page"]

export type PageContext = { data: PageData; reload: () => Promise<void>; base: string }
const SetupContext = createContext<PageContext | null>(null)
export const PageContextProvider = SetupContext.Provider

/** The page this section belongs to, loaded once by PageLayout or by the setup steps. */
export function usePage(): PageContext {
  const outlet = useOutletContext<PageContext>()
  return use(SetupContext) ?? outlet
}

/** Set inside a row of the editor, which already names the section and frames it. */
export const InRowContext = createContext(false)

type SectionProps = { title: string; description?: ReactNode; action?: ReactNode; children?: ReactNode }

export function Section({ title, description, action, children }: SectionProps) {
  if (use(InRowContext)) {
    return (
      <div className="flex flex-col gap-4">
        {(description || action) && (
          <div className="flex flex-wrap items-start justify-between gap-2">
            {description && <p className="min-w-0 flex-1 basis-48 text-sm text-muted-foreground">{description}</p>}
            {action}
          </div>
        )}
        {children}
      </div>
    )
  }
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
  return (
    <ItemGroup className="gap-0">
      {Children.toArray(children).map((row, index) => (
        <Fragment key={index}>
          {index > 0 && <ItemSeparator className="my-0" />}
          {row}
        </Fragment>
      ))}
    </ItemGroup>
  )
}

type RowProps = { title: string; detail?: ReactNode; badges?: ReactNode; actions?: ReactNode }

export function Row({ title, detail, badges, actions }: RowProps) {
  return (
    <Item role="listitem" className="px-0">
      <ItemContent className="min-w-0 basis-48">
        <ItemTitle className="line-clamp-none flex w-auto flex-wrap">
          <span className="[overflow-wrap:anywhere]">{title}</span>
          {badges}
        </ItemTitle>
        {detail && <ItemDescription className="line-clamp-none text-start [overflow-wrap:anywhere]">{detail}</ItemDescription>}
      </ItemContent>
      {actions && <ItemActions className="flex-wrap">{actions}</ItemActions>}
    </Item>
  )
}

export function Hint({ children }: { children: ReactNode }) {
  return <p className="text-sm text-muted-foreground">{children}</p>
}

export function Stats({ items }: { items: readonly (readonly [label: string, value: number])[] }) {
  return (
    <ItemGroup className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,8rem),1fr))] gap-3">
      {items.map(([label, value]) => (
        <Item key={label} role="listitem" variant="outline">
          <ItemContent>
            <ItemTitle className="text-2xl font-semibold tabular-nums">{value}</ItemTitle>
            <ItemDescription className="text-start">{label}</ItemDescription>
          </ItemContent>
        </Item>
      ))}
    </ItemGroup>
  )
}

/** What a tab shows until its own data arrives. */
export function TabState({ error, onRetry }: { error: string | null; onRetry: () => Promise<void> }) {
  return error ? <LoadError error={error} onRetry={onRetry} /> : <CardsSkeleton />
}
