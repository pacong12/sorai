import { ArrowLeftIcon, CalendarHeartIcon, CheckIcon, CircleAlertIcon, CopyIcon, EyeIcon, ImageIcon, LayersIcon, LayoutTemplateIcon, LockIcon, LockOpenIcon, PanelsTopLeftIcon, PaintBucketIcon, PenLineIcon, PlayIcon, Redo2Icon, ShapesIcon, SmileIcon, Trash2Icon, TypeIcon, Undo2Icon, type LucideIcon } from "lucide-react"
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react"
import { useNavigate, useParams } from "react-router"
import { toast } from "sonner"
import { z } from "zod"
import { cardIssues, contrast } from "@domain/design/checks"
import { aboutOf, factsOf, firstEvent, peopleOf, personsOf } from "@domain/design/event"
import { addElements, copiesOf, patchElements, removeElements, reorder, toggleGroup, withPhoto, withStyleOf, withFrame } from "@domain/design/edit"
import { addStroke, type Pen } from "@domain/design/ink"
import { hasOwnSizes, type ButtonAction, cardSchema, type Design, type DesignElement, type EventFacts, fontsIn, type Names } from "@domain/design/model"
import type { SectionWords } from "@domain/design/sections"
import { cardOf, elementsOn, sheetAt, sheetsShown } from "@domain/design/sheets"
import { blankDesign, type SampleWords } from "@domain/design/samples"
import { ConfirmProvider, useConfirm } from "@/components/confirm"
import { CardsSkeleton, LoadError } from "@/components/loading"
import { loadDesignTexts } from "@i18n/design-texts"
import { Alert, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Spinner } from "@/components/ui/spinner"
import { Toggle } from "@/components/ui/toggle"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { apiUpload } from "@/lib/api"
import { formatPrice, m, messageText } from "@/lib/i18n"
import { isLocale } from "@i18n/locales"
import { useApi } from "@/lib/use-api"
import { BillNotice } from "../page/bill-tab"
import { isInSteps } from "../page/missing-parts"
import { pageDataSchema, type PageData } from "../page/page-kit"
import { PageMissing } from "../page/page-layout"
import { type Asset, BackgroundPanel, DecorPanel, DrawPanel, EventPanel, LayersPanel, PhotosPanel, photoFrom, SamplesPanel, ShapesPanel, TextPanel } from "./add-panels"
import { cardPicture } from "./card-picture"
import { EditPanel } from "./edit-panel"
import { CropBar } from "./crop"
import { ChoiceField } from "./fields"
import { FirstGuide } from "./first-guide"
import { colorsOf, preparePicture } from "./pictures"
import { type QuickActions, QuickMenu } from "./quick-menu"
import { SheetRow } from "./sheet-row"
import { Stage } from "./stage"
import { t } from "./texts"
import { Toolbar } from "./toolbar"
import { useDesignSave } from "./use-design-save"
import { useEditor } from "./use-editor"
import { useFonts } from "./use-fonts"

const assetSchema = z.object({ storageKey: z.string(), width: z.number(), height: z.number(), isMine: z.boolean() })
const savedSchema = z.object({ design: cardSchema.nullable(), lockVersion: z.number(), assets: z.array(assetSchema), hasStock: z.boolean() })

const PANELS: readonly (readonly [Panel, LucideIcon])[] = [
  ["samples", LayoutTemplateIcon],
  ["text", TypeIcon],
  ["event", CalendarHeartIcon],
  ["photos", ImageIcon],
  ["draw", PenLineIcon],
  ["decor", SmileIcon],
  ["shapes", ShapesIcon],
  ["background", PaintBucketIcon],
  ["layers", LayersIcon],
]
type Panel = "samples" | "text" | "event" | "photos" | "draw" | "decor" | "shapes" | "background" | "layers"

const WIDE = "(min-width: 64rem)"
/** Smaller than a tablet: the tools for what is picked take the place of the tabs, close to the thumb. */
const TABLET = "(min-width: 48rem)"
const useMedia = (media: string) => useSyncExternalStore((changed) => {
  const query = window.matchMedia(media)
  query.addEventListener("change", changed)
  return () => query.removeEventListener("change", changed)
}, () => window.matchMedia(media).matches)
/** Panels that are about the whole card, which has to stay in sight on a small screen. */
const WHOLE: readonly string[] = ["samples", "background"]

const PENS = ["#2b2540", "#ffffff"] as const
const NUDGE = 4
const NUDGE_FAR = 40
/** Longest entrance and what waits before it, before a play is over. */
const playTime = (design: Design) => Math.max(2.5, ...design.elements.map(({ delay, duration, enter }) => delay + Math.max(duration, enter === "letters" ? 4 : 0))) + 1.5
/** Keys pressed in a field or an open menu are not for the canvas. */
const isElsewhere = (target: EventTarget | null) => target instanceof HTMLElement && target.closest("input, textarea, [contenteditable], [role=slider], [role=dialog], [role=alertdialog], [role=listbox]") !== null

const EXAMPLE_DAYS = 90
/** Stands in until the owner has filled in an event. */
function exampleFacts(locale: string): EventFacts {
  const day = new Date(Date.now() + EXAMPLE_DAYS * 86_400_000).toISOString().slice(0, 10)
  return factsOf({ startsAt: `${day}T10:00`, endsAt: `${day}T12:00`, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone, venueName: `[${t.addPlace}]`, title: `[${t.addEvent}]`, address: `[${t.addAddress}]` }, locale)
}

type EditorProps = { base: string; data: PageData; saved: z.infer<typeof savedSchema>; /** What the page costs, after a change. */ reload: () => Promise<void> }

function DesignEditor({ base, data, saved, reload }: EditorProps) {
  const { page, starter, prices, bill } = data
  const navigate = useNavigate()
  const confirm = useConfirm()
  const isWide = useMedia(WIDE)
  const isPhone = !useMedia(TABLET)
  const isLive = page.status === "published"
  const editor = useEditor(saved.design ?? { ...cardOf(blankDesign()), flow: page.kind === "invitation" ? "scroll" : "swipe" })
  const { card, view, see, design, revision, picked, ids, change, patch, pick, pickExactly, undo, redo } = editor
  const { state, save } = useDesignSave(base, { design: card, revision, lockVersion: saved.lockVersion, isLive })
  const [panel, setPanel] = useState<Panel | "edit" | null>(design.elements.length === 0 ? "samples" : isWide ? "text" : null)
  const [assets, setAssets] = useState<readonly Asset[]>(saved.assets)
  const [uploading, setUploading] = useState(false)
  const [playing, setPlaying] = useState(0)
  const [guest, setGuest] = useState<"short" | "long" | "none">("short")
  const [photoColors, setPhotoColors] = useState<string[]>([])
  const [clipboard, setClipboard] = useState<readonly DesignElement[]>([])
  const [styleFrom, setStyleFrom] = useState<DesignElement | null>(null)
  const [replacing, setReplacing] = useState<string | null>(null)
  const [cropping, setCropping] = useState<string | null>(null)
  /** The small pictures of all sheets, under the canvas. */
  const [showsRow, setShowsRow] = useState(false)
  const [pen, setPen] = useState<Pen>({ color: PENS[0], line: 10 })
  /** The drawing the next line belongs to. */
  const drawing = useRef<string | null>(null)
  const allElements = elementsOn(card)
  useFonts(fontsIn(allElements))

  // The card speaks its own language, not the one of the dashboard.
  const [greeting, setGreeting] = useState({ dear: t.dear, you: t.dearYou, buttons: t.buttonWords })
  useEffect(() => {
    if (isLocale(page.locale)) void loadDesignTexts(page.locale).then(({ dear, dearYou, buttonWords }) => setGreeting({ dear, you: dearYou, buttons: buttonWords }))
  }, [page.locale])
  const isInvitation = page.kind === "invitation"
  const { people, events, gifts } = data.content
  const isHidden = (part: string) => page.hiddenParts.includes(part)
  const does: ButtonAction = isHidden("rsvp") ? "map" : "rsvp"
  const words: SampleWords = {
    title: page.title, message: page.message || starter.message, dear: greeting.dear, you: greeting.you, locale: page.locale,
    invite: isInvitation ? { people: peopleOf(people, page.occasion), button: { does, text: greeting.buttons[does] } } : undefined,
  }
  const sections = useMemo((): SectionWords | null => (isInvitation ? {
    title: page.title, dear: greeting.dear, you: greeting.you, locale: page.locale, people: peopleOf(people, page.occasion), about: aboutOf(page.occasion),
    opening: page.openingText || starter.opening, closing: page.closingText || starter.closing, buttons: greeting.buttons, does,
  } : null), [isInvitation, page.title, page.locale, page.occasion, page.openingText, page.closingText, people, starter, greeting, does])
  const about = useMemo(() => {
    const first = firstEvent(events)
    const persons = personsOf(people, page.occasion)
    return { people: peopleOf(people, page.occasion) || `[${t.addPeople}]`, persons: persons.length > 0 ? persons : [1, 2].map((number) => ({ name: `[${t.addName(number)}]`, parents: `[${t.addParents(number)}]` })), event: first ? factsOf(first, page.locale) : exampleFacts(page.locale) }
  }, [people, events, page.occasion, page.locale])
  const names = useMemo((): Names => ({ guest: { short: "Rina", long: t.longName, none: null }[guest], sender: page.senderName || t.addSender, ...about }), [guest, page.senderName, about])
  const widths = useMemo(() => new Map(assets.map(({ storageKey, width }) => [storageKey, width])), [assets])
  // A button for what the page does not have never reaches a guest.
  const missing = ([["rsvp", isHidden("rsvp")], ["gifts", isHidden("gifts") || gifts.length === 0], ["wishes", !page.allowWishes], ["open", !hasOwnSizes(card)]] as const).flatMap(([action, isMissing]) => (isMissing ? [action] : [])).join()
  const issues = useMemo(() => cardIssues(card, { photoWidths: widths, missing: new Set(missing.split(",") as ButtonAction[]) }), [card, widths, missing])
  const colors = useMemo(() => {
    const used = design.elements.flatMap((element) => [...("color" in element ? [element.color] : []), ...("paint" in element && element.paint ? (element.paint.type === "solid" ? [element.paint.color] : [element.paint.from, element.paint.to]) : [])])
    const ground = design.background.type === "solid" ? [design.background.color] : [design.background.from, design.background.to]
    return { used: [...new Set([...ground, ...used])].slice(0, 12), photo: photoColors }
  }, [design, photoColors])

  const add = (elements: DesignElement[]) => {
    if (!addElements(design, elements)) return void toast.error(t.full)
    change((current) => addElements(current, elements) ?? current)
    pickExactly(elements.map(({ id }) => id))
    // New words are there to be changed; anything else needs the room to be put in place.
    if (!isWide) setPanel(elements.length === 1 && elements[0]?.type === "text" ? "edit" : null)
  }
  const remove = () => {
    change((current) => removeElements(current, new Set(picked.filter(({ locked }) => !locked).map(({ id }) => id))))
    if (!isWide) setPanel(null)
  }
  const duplicate = () => add(copiesOf(picked, 40))
  const [only] = picked
  const isOne = picked.length === 1
  const copyStyle = isOne && only ? () => setStyleFrom(only) : null
  const pasteStyle = styleFrom && picked.length > 0 ? () => change((current) => patchElements(current, ids, (element) => (element.locked ? element : withStyleOf(element, styleFrom)))) : null
  const cut = () => {
    setClipboard(picked)
    remove()
  }
  const paste = clipboard.length > 0 ? () => add(copiesOf(clipboard, 40)) : null
  const swapped = isOne && only?.type === "photo" && only.id === replacing ? only.id : null
  const swap = (id: string, asset: string) => {
    change((current) => withPhoto(current, id, asset))
    setReplacing(null)
    pickExactly([id])
    setPanel(isWide ? "photos" : null)
    setCropping(id)
  }
  /** Asks for a photo for a frame that is empty or gets another one. */
  const askPhoto = (id: string) => {
    setReplacing(id)
    setCropping(null)
    setPanel("photos")
  }
  /** A free photo is in the account now, and goes where an own one would. */
  const take = (asset: Asset, frame: string | null) => {
    setAssets((current) => [asset, ...current.filter(({ storageKey }) => storageKey !== asset.storageKey)])
    if (frame) swap(frame, asset.storageKey)
    else add([photoFrom(design, asset)])
  }
  const sizeOfPhoto = (key: string) => assets.find(({ storageKey }) => storageKey === key)
  const layFrame = (frame: DesignElement) => {
    if (!addElements(design, [frame])) return void toast.error(t.full)
    change((current) => addElements(current, [frame]) ?? current)
    pickExactly([frame.id])
    askPhoto(frame.id)
  }
  const cropSize = isOne && only?.type === "photo" && only.id === cropping && only.asset && !only.locked ? sizeOfPhoto(only.asset) : undefined
  const stroke = (points: number[]) => {
    const drawn = addStroke(design, drawing.current, points, pen)
    if (!drawn) return void toast.error(t.full)
    drawing.current = drawn.id
    change(() => drawn.design)
  }
  const openPanel = (next: Panel | "edit") => {
    drawing.current = null
    setReplacing(null)
    if (next === "draw") {
      pick([])
      // Until they choose a color, one that shows on this card.
      const ground = design.background.type === "solid" ? design.background.color : design.background.from
      const shows = PENS.reduce((best, each) => (contrast(each, ground) > contrast(best, ground) ? each : best))
      setPen((current) => (PENS.some((each) => each === current.color) ? { ...current, color: shows } : current))
    }
    setPanel(next)
  }
  const finishDrawing = () => {
    if (drawing.current) pickExactly([drawing.current])
    drawing.current = null
    setPanel(isWide ? "layers" : null)
  }

  const upload = async (files: File[], onto: string | null = null) => {
    setUploading(true)
    const added: Asset[] = []
    for (const source of files) {
      const picture = await preparePicture(source)
      if (!picture) {
        toast.error(messageText("photo_type"))
        continue
      }
      const form = new FormData()
      form.set("file", picture.file)
      form.set("width", String(picture.width))
      form.set("height", String(picture.height))
      const result = await apiUpload("/assets", assetSchema, form)
      if (result.ok) added.push(result.data)
      else toast.error(messageText(result.code))
    }
    setUploading(false)
    if (added.length === 0) return
    setAssets((current) => [...added.toReversed(), ...current])
    // One picture was chosen to be used now; several are for later.
    const [first] = added
    if (!first || added.length !== 1) return
    if (onto) swap(onto, first.storageKey)
    else add([photoFrom(design, first)])
  }

  const play = () => {
    pick([])
    setPlaying((run) => run + 1)
  }
  useEffect(() => {
    if (!playing) return
    const timer = setTimeout(() => setPlaying(0), playTime(design) * 1000)
    return () => clearTimeout(timer)
    // Only a new run starts the clock again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing])

  // What link previews show. It is made here because the server has no browser, and going without it is no reason to stop anybody.
  const sendPicture = async () => {
    // Of several sheets it shows the first, as the guest will.
    const front = sheetAt(sheetsShown(card), 0)
    if (!front) return
    // Everyone sees it, so an event for invited guests only stays out of it.
    const open = firstEvent(events.filter(({ isPrivate }) => !isPrivate))
    const sharedNames: Names = { guest: null, sender: page.senderName, people: peopleOf(people, page.occasion), persons: personsOf(people, page.occasion), event: open && factsOf(open, page.locale) }
    try {
      const file = await cardPicture(front, sharedNames)
      if (!file) return
      const form = new FormData()
      form.set("file", file)
      await apiUpload(`${base}/design/picture`, z.unknown(), form, "PUT")
    } catch (error) {
      console.warn("No preview picture", error)
    }
  }
  const pictured = useRef(revision)
  // A photo that is not paid for yet must not show up in a link that is already out.
  const isPicturable = isLive && state === "saved" && bill.totalAmount === 0
  useEffect(() => {
    if (!isPicturable || pictured.current === revision) return
    pictured.current = revision
    void sendPicture()
  })

  const leave = async () => {
    const go = () => navigate(isInSteps(page) ? `${base}/setup/look` : `${base}/look`)
    if (isLive && state !== "saved") return confirm({ title: t.leaveTitle, description: t.leaveIntro, action: t.leave, onConfirm: async () => { go(); return true } })
    if (!(await save())) return
    if (!isLive && allElements.length > 0) void sendPicture()
    go()
  }
  const seePage = async () => {
    // Opened first: a browser only allows a new window right after the click.
    const page_ = window.open("", "_blank")
    if (await save()) page_?.location.replace(`/dashboard${base.replace("/pages/", "/p/")}/preview?format=canvas`)
    else page_?.close()
  }

  const keys = useRef<(event: KeyboardEvent) => void>(() => undefined)
  useEffect(() => {
    keys.current = (event) => {
      if (isElsewhere(event.target) || playing) return
      const key = event.key.toLowerCase()
      const command = event.metaKey || event.ctrlKey
      const arrow = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[key]
      // With Alt a Mac types another letter, so the key itself counts.
      const styling = command && event.altKey ? { KeyC: copyStyle, KeyV: pasteStyle }[event.code] : null
      if (styling) {
        event.preventDefault()
        return styling()
      }
      const run = command && event.altKey ? null : command
        ? { z: event.shiftKey ? redo : undo, y: redo, d: picked.length > 0 ? duplicate : null, g: () => change((current) => toggleGroup(current, ids)), a: () => pick(design.elements.map(({ id }) => id)), s: () => void save(),
            c: () => setClipboard(picked), x: cut, v: paste }[key]
        : { pageup: () => see(view - 1), pagedown: () => see(view + 1), delete: remove, backspace: remove, escape: () => (cropSize ? setCropping(null) : pick([])), "]": () => change((current) => reorder(current, ids, "forward")), "[": () => change((current) => reorder(current, ids, "backward")) }[key]
      if (arrow && picked.length > 0) {
        const [dx = 0, dy = 0] = arrow.map((step) => step * (event.shiftKey ? NUDGE_FAR : NUDGE))
        change((current) => patchElements(current, withFrame(current, ids), (element) => (element.locked ? element : { ...element, x: element.x + dx, y: element.y + dy })), "nudge")
      } else if (run) run()
      else if (!command || !"zyd".includes(key)) return
      event.preventDefault()
    }
  })
  useEffect(() => {
    const press = (event: KeyboardEvent) => keys.current(event)
    const pasteFiles = (event: ClipboardEvent) => {
      const files = [...(event.clipboardData?.files ?? [])].filter(({ type }) => type.startsWith("image/"))
      if (files.length > 0 && !isElsewhere(event.target)) void upload(files)
    }
    window.addEventListener("keydown", press)
    window.addEventListener("paste", pasteFiles)
    return () => {
      window.removeEventListener("keydown", press)
      window.removeEventListener("paste", pasteFiles)
    }
  })

  const adding = { editor, add, locale: page.locale }
  const cropOnly = () => {
    setCropping(only?.id ?? null)
    if (!isWide) setPanel(null)
  }
  const edit = <EditPanel editor={editor} colors={colors} page={page.locale} onDuplicate={duplicate} onDelete={remove} onCopyStyle={copyStyle} onPasteStyle={pasteStyle}
    photoSize={sizeOfPhoto}
    onCropPhoto={cropOnly}
    onReplacePhoto={() => only && askPhoto(only.id)} />
  // The settings make room again once nothing is picked.
  const shown = panel === "edit" && picked.length === 0 ? (isWide ? "text" : null) : panel
  const content = shown && {
    samples: () => <SamplesPanel key={greeting.dear} editor={editor} words={words} sections={sections} occasion={page.occasion} names={{ guest: "Rina", sender: "Dito", ...about }} />,
    text: () => <TextPanel {...adding} isInvitation={isInvitation} />,
    event: () => <EventPanel {...adding} words={greeting.buttons} hasEvent={events.length > 0} />,
    photos: () => <PhotosPanel {...adding} hasStock={saved.hasStock} onTaken={(asset) => take(asset, swapped)} price={prices.photo === 0 ? null : formatPrice(prices.photo, prices.currency)} assets={assets} onFrame={layFrame} onReplace={swapped ? (asset) => swap(swapped, asset) : null} uploading={uploading} onUpload={(files) => void upload(files, swapped)} onDeleted={(key) => setAssets((current) => current.filter(({ storageKey }) => storageKey !== key))} />,
    draw: () => <DrawPanel pen={pen} onPen={setPen} colors={colors} onDone={finishDrawing} />,
    decor: () => <DecorPanel {...adding} />,
    shapes: () => <ShapesPanel {...adding} />,
    background: () => <BackgroundPanel editor={editor} colors={colors} onPhotoColors={(asset) => void colorsOf(`/asset/${asset}`).then(setPhotoColors, () => undefined)} />,
    layers: () => <LayersPanel editor={editor} />,
    edit: () => edit,
  }[shown]()
  const hasPicked = picked.length > 0
  const actions: QuickActions = {
    copy: hasPicked ? () => setClipboard(picked) : null,
    paste,
    duplicate: hasPicked ? duplicate : null,
    copyStyle,
    pasteStyle,
    lock: hasPicked ? () => patch({ locked: !picked.every(({ locked }) => locked) }, "lock") : null,
    isLocked: hasPicked && picked.every(({ locked }) => locked),
    front: hasPicked ? () => change((current) => reorder(current, ids, "front")) : null,
    back: hasPicked ? () => change((current) => reorder(current, ids, "back")) : null,
    remove: picked.some(({ locked }) => !locked) ? remove : null,
  }
  const quickSize = isWide ? "icon-sm" : "icon"
  const tools = cropSize && only?.type === "photo" ? (
    <CropBar isLow={isPhone} zoom={only.zoom} onZoom={(zoom) => change((current) => patchElements(current, new Set([only.id]), (element) => ({ ...element, zoom }) as DesignElement), `cropzoom:${only.id}`)} onDone={() => setCropping(null)} />
  ) : (
    <Toolbar editor={editor} colors={colors} page={page.locale} onReplacePhoto={() => only && askPhoto(only.id)} onCropPhoto={only?.type === "photo" && only.asset && !only.locked && sizeOfPhoto(only.asset) ? cropOnly : null} onCopyStyle={copyStyle} onPasteStyle={pasteStyle}
      isOpen={shown === "edit"}
      onMore={() => (shown === "edit" && !isWide ? setPanel(null) : openPanel("edit"))}
      onDone={isPhone ? () => { pick([]); setPanel(null) } : null} />
  )
  const hasLowTools = isPhone && hasPicked && playing === 0 && (!shown || shown === "edit")
  const status = { saved: t.saved, unsaved: t.unsaved, saving: t.saving, failed: t.notSaved, conflict: t.notSaved }[state]
  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background">
      <header className="flex flex-wrap items-center gap-1 border-b px-2 py-1.5 max-sm:gap-0 max-sm:px-1">
        <Button size="icon-lg" variant="ghost" aria-label={t.back} onClick={() => void leave()}>
          <ArrowLeftIcon className="rtl:rotate-180" />
        </Button>
        <h1 className="hidden min-w-0 truncate font-heading font-semibold sm:block">{page.title || t.title}</h1>
        <span role="status" className="flex items-center gap-1 px-1 text-xs text-muted-foreground">
          {state === "saving" ? <Spinner className="size-3" /> : state === "saved" ? <CheckIcon className="size-3" /> : null}
          <span className="max-sm:sr-only">{status}</span>
        </span>
        <div className="ms-auto flex items-center gap-1 max-sm:gap-0">
          <Button size="icon-lg" variant="ghost" aria-label={t.undo} disabled={!undo} onClick={() => undo?.()}><Undo2Icon /></Button>
          <Button size="icon-lg" variant="ghost" aria-label={t.redo} disabled={!redo} onClick={() => redo?.()}><Redo2Icon /></Button>
          <Button size="lg" variant="ghost" aria-label={t.play} disabled={playing > 0 || design.elements.length === 0} onClick={play}><PlayIcon /><span className="hidden xl:inline">{t.play}</span></Button>
          <Popover>
            <PopoverTrigger render={<Button size="lg" variant="ghost" aria-label={`${t.check}: ${issues.length}`} />}>
              <CircleAlertIcon />
              <span className="hidden xl:inline">{t.check}</span>
              {issues.length > 0 && <Badge className="tabular-nums">{issues.length}</Badge>}
            </PopoverTrigger>
            <PopoverContent align="end" className="gap-4">
              <ChoiceField label={t.tryAs} options={["short", "long", "none"] as const} names={t.guests} value={guest} onChange={setGuest} />
              {issues.length === 0 ? <p className="text-muted-foreground">{t.allGood}</p> : (
                <ul className="flex flex-col gap-1">
                  {issues.map(({ code, id, sheet }) => (
                    <li key={id}>
                      <Button variant="outline" className="h-auto w-full justify-start py-2 text-start whitespace-normal" onClick={() => { see(sheet); pickExactly([id]); if (!isWide && code !== "empty_sheet") setPanel("edit") }}>{card.sheets.length > 1 ? `${t.page(sheet + 1)}: ${t.issues[code]}` : t.issues[code]}</Button>
                    </li>
                  ))}
                </ul>
              )}
            </PopoverContent>
          </Popover>
          <Button size="lg" variant="ghost" aria-label={t.seePage} onClick={() => void seePage()}><EyeIcon /><span className="hidden xl:inline">{t.seePage}</span></Button>
          {isLive ? <Button size="lg" disabled={state === "saved" || state === "saving"} onClick={() => void save().then((done) => (done ? reload() : undefined))}>{t.update}</Button> : <Button size="lg" onClick={() => void leave()}>{t.done}</Button>}
        </div>
      </header>
      {(state === "conflict" || state === "failed") && (
        <Alert variant="destructive" className="rounded-none border-x-0">
          <AlertTitle className="flex flex-wrap items-center justify-between gap-2">
            {state === "conflict" ? t.conflict : t.notSaved}
            <Button size="sm" variant="outline" onClick={() => (state === "conflict" ? window.location.reload() : void save())}>{state === "conflict" ? t.reload : t.retry}</Button>
          </AlertTitle>
        </Alert>
      )}
      {isLive && bill.totalAmount > 0 && <div className="p-2"><BillNotice base={base} totalAmount={bill.totalAmount} currency={bill.currency} text={m.billAdded} /></div>}
      <div className="flex min-h-0 flex-1 max-lg:flex-col-reverse">
        <Tabs orientation={isWide ? "vertical" : "horizontal"} value={shown} onValueChange={(next) => openPanel(next as Panel | "edit")} className="shrink-0 gap-0 data-horizontal:flex-col-reverse data-vertical:border-e">
          {hasLowTools ? tools : <div className="overflow-auto max-lg:border-t lg:w-21 lg:shrink-0 lg:border-e">
            <TabsList variant="line" aria-label={t.title} className="w-fit min-w-full justify-start gap-0 group-data-horizontal/tabs:h-auto">
              {PANELS.filter(([name]) => name !== "event" || isInvitation).map(([name, Icon]) => (
                // On a phone a second tap closes the panel, for more room.
                <TabsTrigger key={name} value={name} onClick={() => !isWide && shown === name && setPanel(null)} className="h-14 min-w-16 flex-col justify-center! gap-1 text-xs after:hidden data-active:text-primary dark:data-active:text-primary lg:h-16 lg:flex-none lg:data-active:bg-muted!">
                  <Icon className="size-5!" />
                  {t.tabs[name]}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>}
          {content && <div role="tabpanel" aria-label={shown ? t.tabs[shown] : undefined} className="min-h-0 overflow-y-auto overscroll-contain p-4 max-lg:max-h-[38dvh] max-lg:border-t lg:w-72">{content}</div>}
        </Tabs>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        {!isPhone && playing === 0 && tools}
        <Stage key={playing} editor={editor} names={names} playing={playing > 0}
          onDropFiles={(files, onto) => void upload(files, onto)}
          onDropAsset={(key, onto, at) => {
            const asset = assets.find(({ storageKey }) => storageKey === key)
            if (!asset) return
            if (onto) return swap(onto, key)
            const photo = photoFrom(design, asset)
            add([{ ...photo, x: at.x - photo.w / 2, y: at.y - photo.h / 2 }])
          }}
          crop={cropSize && only?.type === "photo" ? { element: only, size: cropSize } : null}
          onCrop={setCropping}
          onEmptyFrame={askPhoto}
          onOpenButton={() => openPanel("edit")}
          ink={shown === "draw" ? { pen, onStroke: stroke } : null}
          menu={<QuickMenu actions={actions} />}
          onAddedPage={() => openPanel("samples")}
          keepsFit={!isWide && shown !== null && !WHOLE.includes(shown)}
          onPicked={() => !isWide && panel !== "edit" && setPanel(null)}
          quick={(
            <>
              <Button size={quickSize} variant="ghost" aria-label={t.duplicate} title={t.duplicate} onClick={duplicate}><CopyIcon /></Button>
              <Button size={quickSize} variant="ghost" aria-label={actions.isLocked ? t.unlock : t.lock} title={actions.isLocked ? t.unlock : t.lock} onClick={() => actions.lock?.()}>{actions.isLocked ? <LockOpenIcon /> : <LockIcon />}</Button>
              <Button size={quickSize} variant="ghost" aria-label={t.delete} title={t.delete} onClick={remove}><Trash2Icon /></Button>
            </>
          )}
          footer={!isWide && shown && shown !== "draw" ? null : <Toggle size="sm" aria-label={t.pages} pressed={showsRow} onPressedChange={setShowsRow}><PanelsTopLeftIcon />{t.page(view + 1)} / {card.sheets.length}</Toggle>}
          actions={playing === 0 && <FirstGuide />}
        />
        {/* On a phone an open panel needs the room. */}
        {showsRow && (isWide || !shown) && playing === 0 && <SheetRow editor={editor} names={names} onAdded={() => openPanel("samples")} />}
        </div>
      </div>
    </div>
  )
}

function LoadedDesign({ base }: { base: string }) {
  const page = useApi(base, pageDataSchema)
  const design = useApi(`${base}/design`, savedSchema)
  const error = page.error ?? design.error
  if (error === "not_found") return <PageMissing />
  if (!page.data || !design.data) return error ? <LoadError error={error} onRetry={async () => void (await Promise.all([page.reload(), design.reload()]))} /> : <CardsSkeleton />
  return <DesignEditor base={base} data={page.data} saved={design.data} reload={page.reload} />
}

/** T-103: a card drawn by its owner, on the whole screen. */
export function DesignScreen() {
  const { id = "" } = useParams()
  if (!/^\d+$/.test(id)) return <PageMissing />
  return (
    <ConfirmProvider>
      <LoadedDesign key={id} base={`/pages/${id}`} />
    </ConfirmProvider>
  )
}
