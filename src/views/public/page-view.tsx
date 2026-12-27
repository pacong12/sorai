import type { FC } from "hono/jsx";
import { brand } from "../../config/brand";
import { fontSheet } from "../../domain/design/fonts";
import { type CardDesign, fillText } from "../../domain/design/model";
import { elementsOn } from "../../domain/design/sheets";
import { designCss } from "../../domain/design/style";
import type { HideablePart } from "../../domain/occasion-content";
import { occasionSpec } from "../../domain/occasions";
import type { PageFormat } from "../../domain/page-formats";
import type { PageTheme } from "../../domain/themes";
import { DEFAULT_LOCALE, isLocale } from "../../i18n/locales";
import { publicFlash, publicMessages } from "../../i18n/public-messages";
import type { PageMedia } from "../../modules/media/media.repository";
import type { PageContent } from "../../modules/pages/page-content.repository";
import type { PageRow } from "../../modules/pages/pages.repository";
import type { WishRow } from "../../modules/responses/responses.repository";
import { Document } from "../layout";
import { bodyOf } from "../scenes/body";
import { Flash } from "../ui";
import { calendarLink, ReplyBlock, RsvpBlock, TextBlock, ThemeContext, WishesBlock } from "./blocks";
import { CanvasFormat } from "./formats/canvas";
import { PosterFormat, SheetFormat, TicketFormat } from "./formats/flat";
import type { FormatProps } from "./formats/kit";
import { EnvelopeFormat, FoldFormat } from "./formats/opening";
import { BookFormat, StoryFormat } from "./formats/paged";
import { AlbumBlock } from "./guest-album";
import { CheckinQrBlock, MusicBlock } from "./media-blocks";
import { shownParts } from "./page-parts";
import { SceneCover } from "./scene-cover";

export type Viewer = { recipientName: string | null; recipientCode: string | null; paxQuota: number };

/** T-103: a drawn card, and what its style sheet needs to pass the Content-Security-Policy. */
export type Drawn = { design: CardDesign; nonce: string | undefined };

type PublicPageProps = {
  page: PageRow;
  theme: PageTheme;
  content: PageContent;
  media: PageMedia;
  wishes: WishRow[];
  /** Cards only: what others wrote on it, and the sender's voice. */
  notes?: WishRow[];
  voiceKey?: string | null;
  drawn?: Drawn | null;
  /** Where guests share photos of the event; only when that was paid for. */
  albumHref?: string | undefined;
  viewer: Viewer;
  acceptsResponses: boolean;
  /** false once the RSVP deadline has passed. */
  rsvpOpen: boolean;
  showWatermark: boolean;
  formAction: string;
  now: string;
  calendarBase?: string | undefined;
  checkinQr?: string | undefined;
  flash?: string | undefined;
  /** For the preview of the link in a chat. */
  share?: { image: string; line: string } | undefined;
  /** Marks a demo as an example, from the first screen on. */
  sample?: { label: string; href: string } | undefined;
};

/** Stays at the bottom of the screen, so a guest finds the time or the RSVP form without scrolling through everything. */
function SectionMenu({ sections, label }: { sections: readonly (readonly [id: string, name: string])[]; label: string }) {
  if (sections.length < 2) return null;
  return (
    <nav aria-label={label} class="page-menu sticky bottom-0 z-20 overflow-x-auto border-t border-base-content/10 bg-base-100">
      <ul class="mx-auto flex w-max gap-1 px-3 py-1">
        {sections.map(([id, name]) => (
          <li>
            <a href={`#${id}`} class="btn h-11 px-3 font-medium btn-ghost">
              {name}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** The long page: a cover, a button into it and every part below, with a menu that stays in reach. */
function ScrollFormat({ theme, page, cover, m, parts, replies, flash, music, watermark }: FormatProps) {
  const jumps = parts.flatMap(({ name }): (readonly [string, string])[] => (name === "events" || name === "gallery" || name === "video" || name === "gifts" ? [[name, m[name]]] : []));
  const sections = [...jumps, ...replies.flatMap(({ id }): (readonly [string, string])[] => (id === "rsvp" || id === "wishes" ? [[id, m[id]]] : []))];
  const ending = bodyOf(theme)?.ending;
  return (
    <>
      <SceneCover theme={theme} {...cover} />
      <div id="inside" class="page-body mx-auto flex max-w-xl flex-col gap-12 px-5 py-12">
        {flash}
        {music}
        {parts.map(({ node }) => node)}
        {replies.map(({ node }) => node)}
      </div>
      {ending && <div aria-hidden="true" data-reveal>{ending}</div>}
      {watermark}
      {page.kind === "invitation" && <SectionMenu sections={sections} label={m.menu} />}
    </>
  );
}

const FORMATS: Record<PageFormat, FC<FormatProps>> = {
  scroll: ScrollFormat,
  sheet: SheetFormat,
  poster: PosterFormat,
  envelope: EnvelopeFormat,
  fold: FoldFormat,
  story: StoryFormat,
  ticket: TicketFormat,
  book: BookFormat,
  canvas: CanvasFormat,
};

export function PublicPageView(props: PublicPageProps) {
  const { page, theme, content, media, wishes, notes = [], voiceKey = null, drawn = null, albumHref, viewer, acceptsResponses, rsvpOpen, showWatermark, formAction, now, calendarBase, checkinQr, flash, sample, share } = props;
  const locale = isLocale(page.locale) ? page.locale : DEFAULT_LOCALE;
  const m = publicMessages(locale);
  const formal = occasionSpec(page.occasion)?.register === "formal";
  const greeting = { before: formal ? m.greetingFormal : m.greetingCasual, after: formal ? m.nameSuffixFormal : m.nameSuffixCasual };
  const isInvitation = page.kind === "invitation";
  const qr = isInvitation ? checkinQr : undefined;
  const replies: FormatProps["replies"] = [];
  // A ticket carries the code itself.
  if (qr && page.format !== "ticket") replies.push({ id: "checkin", node: <CheckinQrBlock src={qr} m={m} /> });
  const isShown = (part: HideablePart) => !page.hiddenParts.includes(part);
  if (isInvitation && acceptsResponses && isShown("rsvp")) replies.push({ id: "rsvp", node: <RsvpBlock action={`${formAction}/rsvp`} viewer={viewer} open={rsvpOpen} deadline={page.rsvpDeadline} askFoodNote={page.askFoodNote} m={m} locale={locale} /> });
  if (albumHref) replies.push({ id: "album", node: <AlbumBlock href={albumHref} m={m} /> });
  // A card's replies are for its sender, so guests never see each other's.
  if (page.allowWishes && isInvitation) replies.push({ id: "wishes", node: <WishesBlock action={`${formAction}/wishes`} wishes={wishes} viewer={viewer} open={acceptsResponses} m={m} /> });
  if (page.allowWishes && !isInvitation && acceptsResponses) replies.push({ id: "wishes", node: <ReplyBlock action={`${formAction}/wishes`} viewer={viewer} m={m} /> });
  if (page.closingText.trim() && isShown("closing")) replies.push({ id: "closing", node: <TextBlock text={page.closingText} /> });
  const Format = FORMATS[page.format];
  const drawing = page.format === "canvas" ? drawn?.design : undefined;
  const names = { guest: viewer.recipientName, sender: page.senderName };
  const drawingStyles = drawing && {
    styles: ["/assets/design.css", ...new Set(elementsOn(drawing).flatMap((element) => (element.type === "text" ? [fontSheet(element.font)] : [])))],
    inlineCss: { css: designCss(drawing, names), nonce: drawn?.nonce },
  };
  return (
    <Document title={sample ? `${sample.label}: ${page.title}` : page.title || brand.name} theme={theme} lang={locale} noindex {...drawingStyles} {...(share ? { shareImage: share.image, description: share.line } : {})}>
      <ThemeContext.Provider value={theme}>
        {sample && (
          <a href={sample.href} target="_top" class={`sample-label fixed start-1/2 z-30 max-w-[calc(100vw-1rem)] -translate-x-1/2 truncate rounded-full bg-neutral px-2.5 text-[0.6875rem] leading-5 font-medium text-neutral-content rtl:translate-x-1/2 ${page.format === "story" ? "top-6" : "top-0.5"}`}>
            {sample.label}
          </a>
        )}
        <main class="overflow-x-clip bg-base-100" data-body={theme} data-occasion={page.occasion} data-format={page.format} data-name-font={page.nameFont} data-answered={flash ? true : undefined}>
          {/* Ahead of the page: src/client/formats.ts hides what follows a cover until it is opened. */}
          {bodyOf(theme)?.burst}
          <Format
            theme={theme}
            page={page}
            cover={{ page, viewer, greeting, from: m.from(page.senderName), open: isInvitation ? m.openInvitation : m.openCard, photoKey: media.photos.find((photo) => photo.kind === "cover")?.storageKey }}
            viewer={viewer}
            m={m}
            locale={locale}
            events={content.events}
            parts={shownParts({ page, content, media, notes, voiceKey, viewer, calendarBase, now, m, locale, isWide: page.format === "scroll" || page.format === "envelope" || page.format === "poster" })}
            galleryKeys={media.photos.flatMap((photo) => (photo.kind === "gallery" ? [photo.storageKey] : []))}
            calendarHref={calendarBase ? (event) => calendarLink(calendarBase, event, viewer) : undefined}
            checkinQr={qr}
            replies={replies}
            drawing={drawing}
            flash={flash ? <Flash code={flash} text={!isInvitation && flash === "ok_wish" ? m.replySent : publicFlash(m, flash)} /> : null}
            music={media.music ? <MusicBlock track={media.music} m={m} /> : null}
            watermark={showWatermark ? <footer class="pb-8 text-center text-xs opacity-60">{m.watermark}</footer> : null}
          />
        </main>
      </ThemeContext.Provider>
    </Document>
  );
}
