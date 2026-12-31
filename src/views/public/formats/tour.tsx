import type { Child } from "hono/jsx";
import { formatDate } from "../../../domain/datetime";
import type { PagePart } from "../../../domain/occasion-content";
import type { PublicMessages } from "../../../i18n/public-messages";
import { photoUrl } from "../../../lib/photo-url";
import { bodyOf } from "../../scenes/body";
import { CoverFrame, SceneCover } from "../scene-cover";
import type { ShownPart } from "../page-parts";
import { type FormatProps, pagesOf } from "./kit";

/** Where in the house a part is shown: before a drawn curtain, on a wall, among hanging photos, or at the seat of honor at the end. */
type RoomKind = "curtain" | "wall" | "gallery" | "seat";
type Room = { kind: RoomKind; /** What the buttons call it; without a name they only say "next". */ name?: string | undefined; photos?: readonly string[]; node: Child };

/** More than these do not hang in the gallery; then all of them are on a page of their own. */
const HANGING = 5;

const named = (part: PagePart, m: PublicMessages): string | undefined => {
  if (part === "events" || part === "gallery" || part === "video" || part === "gifts" || part === "stories" || part === "voice" || part === "notes" || part === "countdown") return m[part];
  if (part === "purpose" || part === "prayer" || part === "agenda" || part === "bring" || part === "contact" || part === "giftIdeas" || part === "apology" || part === "hopes" || part === "highlights" || part === "reason") return m.details[part];
  return undefined;
};

const Paper = ({ children }: { children: Child }) => <div class="tour-paper">{children}</div>;
const onPaper = (parts: ShownPart[], m: PublicMessages): Room[] =>
  pagesOf(parts).map((page) => ({ kind: "curtain", name: page.map(({ name }) => (name === "countdown" ? undefined : named(name, m))).find(Boolean) ?? page.map(({ name }) => named(name, m)).find(Boolean), node: <Paper>{page.map(({ node }) => node)}</Paper> }));

/** T-134: the long page as a walk through a house. src/client/tour.ts leads the way in 3D; without it the same parts follow each other below the cover. */
export function TourFormat({ theme, page, cover, m, locale, parts, people, events, galleryKeys, replies, answered, flash, music, watermark, menu }: FormatProps & { menu: Child }) {
  const names = page.title || page.senderName;
  const first = events.reduce<(typeof events)[number] | undefined>((earliest, event) => (!earliest || event.startsAt < earliest.startsAt ? event : earliest), undefined);
  const welcoming: readonly PagePart[] = ["opening", "occasionLine"];
  const portraits = people.filter(({ photo }) => photo);
  const rooms: Room[] = [
    {
      kind: "curtain",
      name: names,
      node: (
        <>
          <div class="tour-only flex flex-col items-center gap-3">
            <CoverFrame theme={theme} occasion={page.occasion} photoKey={cover.photoKey} />
            <p class="tour-title">{names}</p>
            {first && <p>{formatDate(first.startsAt.slice(0, 10), locale)}</p>}
          </div>
          {parts.filter(({ name }) => welcoming.includes(name)).map(({ node }) => node)}
        </>
      ),
    },
  ];
  let waiting: ShownPart[] = [];
  const flush = () => {
    rooms.push(...onPaper(waiting, m));
    waiting = [];
  };
  for (const part of parts) {
    if (welcoming.includes(part.name)) continue;
    if (part.name === "people" && portraits.length > 0) {
      flush();
      rooms.push(
        ...portraits.map(({ name, parents, age, photo }, i): Room => ({
          kind: "wall",
          name,
          photos: photo ? [photo] : [],
          node: (
            <>
              {i === 0 && <div class="plain-only">{part.node}</div>}
              <div class="tour-only tour-caption">
                <p class="tour-title">{name}</p>
                {age !== null && <p>{m.age(age)}</p>}
                {parents && <p>{parents}</p>}
              </div>
            </>
          ),
        })),
      );
    } else if (part.name === "gallery") {
      flush();
      rooms.push({ kind: "gallery", name: m.gallery, photos: galleryKeys.slice(0, HANGING), node: <>{galleryKeys.length <= HANGING && <div class="plain-only">{part.node}</div>}<p class="tour-only tour-caption tour-title">{m.gallery}</p></> });
      if (galleryKeys.length > HANGING) rooms.push({ kind: "curtain", name: m.gallery, node: <Paper>{part.node}</Paper> });
    } else waiting.push(part);
  }
  flush();
  for (const { id, node } of replies) if (id !== "closing") rooms.push({ kind: "curtain", name: id === "rsvp" || id === "wishes" || id === "album" ? m[id] : id === "checkin" ? m.checkinTitle : undefined, node: <Paper>{node}</Paper> });
  rooms.push({
    kind: "seat",
    node: (
      <>
        <p class="tour-only tour-title">{names}</p>
        {replies.find(({ id }) => id === "closing")?.node}
        {music}
        {watermark}
      </>
    ),
  });
  const ending = bodyOf(theme)?.ending;
  return (
    <>
      <SceneCover theme={theme} {...cover} />
      <div id="inside" data-tour-rooms data-answer={answered} class="page-body mx-auto flex max-w-xl flex-col gap-12 px-5 py-12">
        {flash && <div data-tour-flash>{flash}</div>}
        {rooms.map(({ kind, name, photos = [], node }, i) => (
          <section id={`room-${i + 1}`} tabindex={-1} data-room={kind} data-name={name} data-photos={photos.map(photoUrl).join(" ") || undefined} class="tour-room">
            {node}
          </section>
        ))}
      </div>
      {ending && <div aria-hidden="true" data-reveal class="plain-only">{ending}</div>}
      <nav hidden aria-label={m.menu} data-tour-nav class="tour-nav">
        <button type="button" data-tour-next={m.next} class="btn rounded-full btn-secondary">{m.next}</button>
        <ol>
          {rooms.map(({ name }, i) => (
            <li>
              <a href={`#room-${i + 1}`} aria-label={name ?? String(i + 1)} />
            </li>
          ))}
        </ol>
      </nav>
      <div class="plain-only contents">{menu}</div>
    </>
  );
}
