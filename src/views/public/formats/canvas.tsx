import type { Child } from "hono/jsx";
import type { PagePart } from "../../../domain/occasion-content";
import { decorPicture } from "../../../domain/design/decor";
import { COUNTDOWN_UNITS, timeLeft } from "../../../domain/design/event";
import { ADDRESS_TOKEN, type CardDesign, DATE_TOKEN, type DesignElement, EVENT_TOKEN, fillText, type Names, PERSON_TOKENS, PLACE_TOKEN, type Sheet, TIME_TOKEN } from "../../../domain/design/model";
import { elementsOn, openingOf } from "../../../domain/design/sheets";
import { curveOf, drawingOf, elementDomId, entranceOf, envelopeSheet, groundDomId, isAcross, isLetters, letterPieces, sheetDomId, WEATHER_PIECES } from "../../../domain/design/style";
import { CakeStage } from "./cake";
import type { ButtonLinks, FormatProps } from "./kit";
import { Replies } from "./kit";
import { EnvelopeStage } from "./opening";

type Shown = { names: Names; links: ButtonLinks; now: string; /** On one long page, whose borders go on to the edges of the screen. */ isLong?: boolean; /** A picture of itself, without a link or motion. */ isStill?: boolean };

/** A button nobody can use and a countdown that is over are not on the card at all. */
const isShown = (element: DesignElement, { names, links, now }: Shown) => (element.type === "button" ? links[element.does] !== undefined : element.type !== "countdown" || timeLeft(names.event, Date.parse(now)) !== null);

function Inside({ element, ...shown }: { element: DesignElement } & Shown): Child {
  const { names, links, now, isLong } = shown;
  switch (element.type) {
    case "text": {
      if (element.curve !== 0) {
        const { words, size, width, height, path, spacing, edge, colors } = curveOf(element, names);
        const at = `dzc-${element.id}`;
        return (
          <svg class="dz-in" data-type="curve" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={words}>
            <defs>
              <path id={at} d={path} />
              {colors && <linearGradient id={`${at}g`}>{colors.map((color, index) => <stop offset={index / (colors.length - 1)} stop-color={color} />)}</linearGradient>}
            </defs>
            <text font-size={size} letter-spacing={spacing} text-anchor="middle" fill={colors ? `url(#${at}g)` : "currentColor"} {...(edge ? { stroke: edge.color, "stroke-width": edge.width * 2, "stroke-linejoin": "round", "paint-order": "stroke" } : {})}>
              <textPath href={`#${at}`} startOffset="50%">{words}</textPath>
            </text>
          </svg>
        );
      }
      const text = fillText(element, names);
      return (
        <div class="dz-in" data-type="text" dir="auto">
          {isLetters(element) ? letterPieces(text).map((piece) => <span>{piece}</span>) : text}
        </div>
      );
    }
    case "photo":
      return (
        <div class="dz-in" data-type="photo" data-shape={element.shape}>
          <img src={`/asset/${element.asset}`} alt={element.alt} decoding="async" />
        </div>
      );
    case "shape":
      return <div class="dz-in" data-type="shape" data-shape={element.shape} />;
    case "draw": {
      const { viewBox, paths, line } = drawingOf(element);
      return (
        <svg class="dz-in" data-type="draw" viewBox={viewBox} aria-hidden="true" fill="none" stroke="currentColor" stroke-width={line} stroke-linecap="round" stroke-linejoin="round">
          {paths.map((d) => <path d={d} />)}
        </svg>
      );
    }
    case "decor":
      return isLong && isAcross(element) ? <div class="dz-in" data-type="decor" /> : <img class="dz-in" data-type="decor" src={decorPicture(element.name)} alt="" />;
    case "button": {
      const href = links[element.does];
      if (shown.isStill) return <span class="dz-in" data-type="button" dir="auto">{element.text}</span>;
      return (
        <a class="dz-in" data-type="button" dir="auto" href={href} {...(href?.startsWith("https:") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
          {element.text}
        </a>
      );
    }
    case "countdown": {
      const left = timeLeft(names.event, Date.parse(now));
      return (
        <div class="dz-in" data-type="countdown" role="timer" data-countdown={names.event?.startsAt ?? ""}>
          {COUNTDOWN_UNITS.map((unit, index) => (
            <span>
              <b data-unit={unit}>{left?.[unit] ?? 0}</b>
              <small dir="auto">{names.event?.units[index]}</small>
            </span>
          ))}
        </div>
      );
    }
  }
}

/** A drawing, as src/domain/design/style.ts describes it in the style sheet of the page. */
export function Drawing({ sheet, ...shown }: { sheet: Sheet } & Shown) {
  // What lies over a button must not catch the tap.
  const hasButton = sheet.elements.some(({ type }) => type === "button");
  return (
    <div class="dz mx-auto shrink-0 shadow-xl" id={sheetDomId(sheet.id)} data-playing={shown.isStill ? undefined : true}>
      {sheet.weather !== "none" && <div class="dz-air" data-weather={sheet.weather} aria-hidden="true">{Array.from({ length: WEATHER_PIECES }, () => <i />)}</div>}
      {sheet.elements.filter((element) => isShown(element, shown)).map((element) => (
        <div class="dz-el" id={elementDomId(element.id)} data-through={element.type !== "button" && hasButton ? true : undefined}>
          <div class="dz-enter" data-enter={entranceOf(element)}>
            <div class="dz-loop" data-loop={element.loop}>
              <Inside element={element} {...shown} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/** Several sheets in a row to swipe. src/client/formats.ts adds the buttons and starts the motion of a sheet when it comes up. */
function Sheets({ card, m, ...shown }: { card: CardDesign; m: FormatProps["m"] } & Shown) {
  const count = card.sheets.length;
  return (
    <div class="w-full" data-sheets>
      <div class="sheets-track flex snap-x snap-mandatory overflow-x-auto" tabindex={0} role="group">
        {card.sheets.map((sheet, index) => (
          <section class="flex w-full shrink-0 snap-center snap-always justify-center" aria-label={`${index + 1} / ${count}`} data-sheet>
            <Drawing sheet={sheet} {...shown} />
          </section>
        ))}
      </div>
      <Turns count={count} m={m} />
    </div>
  );
}

const Turns = ({ count, m }: { count: number; m: FormatProps["m"] }) => (
  <div class="sheets-nav hidden h-15 items-center justify-center gap-3">
    <button type="button" data-step="-1" class="btn btn-circle btn-secondary btn-sm" aria-label={m.previous}>
      <Arrow d="m15 18-6-6 6-6" />
    </button>
    <span class="min-w-12 text-center text-sm tabular-nums" dir="ltr" aria-live="polite" data-sheet-count>{`1 / ${count}`}</span>
    <button type="button" data-step="1" class="btn btn-circle btn-secondary btn-sm" aria-label={m.next}>
      <Arrow d="m9 18 6-6-6-6" />
    </button>
  </div>
);

/** On the seal of an envelope that names nobody. */
const Bloom = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    {[0, 60, 120, 180, 240, 300].map((turn) => <ellipse cx="12" cy="6" rx="2.6" ry="4.6" transform={`rotate(${turn} 12 12)`} />)}
  </svg>
);

/** T-130: the sheets are the pages of a book. Without a script they lie below each other. */
function Book({ card, m, ...shown }: { card: CardDesign; m: FormatProps["m"] } & Shown) {
  const count = card.sheets.length;
  return (
    <div class="drawn-stage">
      <div class="drawn-book" data-book="first" tabindex={0} role="group">
        {card.sheets.map((sheet, index) => (
          <section class="book-page" aria-label={`${index + 1} / ${count}`}>
            <Drawing sheet={sheet} {...shown} />
          </section>
        ))}
      </div>
      <Turns count={count} m={m} />
    </div>
  );
}

/** T-130: a card that opens to the side: the first sheet is its front, the others are inside, below each other. */
function Door({ card, open, isOpen, insideId, ...shown }: { card: CardDesign; /** On the button below, when the front has none. */ open: string; isOpen: boolean; insideId: string | undefined } & Shown) {
  const [front, ...inside] = card.sheets;
  const hasButton = front?.elements.some((element) => element.type === "button" && element.does === "open");
  return (
    <div class="drawn-stage" data-opens={isOpen ? "open" : "closed"}>
      <div class="door">
        <div class="door-front">
          <div class="door-face">{front && <Drawing sheet={front} {...shown} />}</div>
          <div class="door-back" aria-hidden="true" />
        </div>
        <div class="door-inside" id={insideId}>
          {inside.map((sheet) => <Drawing sheet={sheet} {...shown} />)}
        </div>
      </div>
      {!hasButton && <a href="#inside" data-opener class="page-open btn rounded-full btn-secondary">{open}</a>}
    </div>
  );
}
/** T-128: one long page. The first sheet is a cover: src/client/formats.ts keeps the rest back until the guest opens it, and starts the motion of each as it comes into view. */
function LongPage({ card, music, insideId, ...shown }: { card: CardDesign; music: Child | null; insideId: string | undefined } & Shown) {
  const [cover, ...rest] = card.sheets;
  const section = (sheet: Sheet) => (
    <section class="long-sheet" id={groundDomId(sheet.id)} data-sheet>
      <Drawing sheet={sheet} {...shown} />
    </section>
  );
  return (
    <>
      {cover && <div data-long-cover data-depth="scroll">{section(cover)}</div>}
      <div id={insideId} data-long-rest>
        {rest.map(section)}
        {music && <div class="music-corner">{music}</div>}
      </div>
    </>
  );
}
const Arrow = ({ d }: { d: string }) => (
  <svg class="size-4 rtl:rotate-180" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

/** T-103, T-112: a page its owner drew. What else they filled in, and the forms, follow below it. */
export function CanvasFormat(props: FormatProps) {
  const { page, flash, drawing, names, links, now, m, cover } = props;
  // The samples start with the message on the card, and a guest should not read it twice.
  const texts = drawing ? elementsOn(drawing).flatMap((element) => (element.type === "text" ? [element.text] : [])) : [];
  const isOn = (words: string) => words.trim() !== "" && texts.some((text) => text.includes(words.trim()));
  const shown = { names, links, now };
  const counts = drawing && elementsOn(drawing).some(({ type }) => type === "countdown");
  const [first] = drawing?.sheets ?? [];
  const isLong = drawing?.flow === "scroll";
  // The people are on it by name; below they would only come again, unless that is where their photos are.
  const introduces = drawing?.sheets.find(({ elements }) => elements.some((element) => element.type === "text" && element.text.includes(PERSON_TOKENS[0].name)));
  const persons = names.persons?.length ?? 0;
  const isIntroduced = introduces !== undefined && persons <= texts.filter((text) => PERSON_TOKENS.some(({ name }) => text.includes(name))).length && (!props.hasPeoplePhotos || introduces.elements.some(({ type }) => type === "photo"));
  // One event that is on it whole, with its map and calendar, is not told again. A dress code, a note or a pin on the map is only below.
  const [event, another] = props.events;
  const has = (does: string) => drawing !== undefined && elementsOn(drawing).some((element) => element.type === "button" && element.does === does);
  const isEventDrawn = event !== undefined && !another && !event.dressCode && !event.note && event.latitude === null && has("map") && has("calendar") && [EVENT_TOKEN, DATE_TOKEN, TIME_TOKEN, PLACE_TOKEN, ADDRESS_TOKEN].every((token) => texts.some((text) => text.includes(token)));
  const drawn: Partial<Record<PagePart, boolean | undefined>> = { message: isOn(page.message), opening: isOn(page.openingText), countdown: counts, people: isIntroduced, events: isEventDrawn };
  const parts = props.parts.filter(({ name }) => !drawn[name]);
  const replies = props.replies.filter(({ id }) => !(id === "closing" && isOn(page.closingText)));
  const opening = drawing && openingOf(drawing, page.occasion);
  // Where a link to the inside leads: past the envelope or the cake, else to what the drawing itself opens.
  const insideId = opening ? undefined : "inside";
  const sheets = () => {
    if (!drawing || !first) return null;
    if (isLong) return <LongPage card={drawing} music={props.music} insideId={insideId} {...shown} isLong />;
    if (drawing.sheets.length === 1) return <Drawing sheet={first} {...shown} />;
    if (drawing.flow === "book") return <Book card={drawing} m={m} {...shown} />;
    if (drawing.flow === "fold") return <Door card={drawing} open={cover.open} isOpen={flash !== null} insideId={insideId} {...shown} />;
    return <Sheets card={drawing} m={m} {...shown} />;
  };
  const inside = (
    <>
      {/* Above the drawing: that is where the page opens again after an answer. */}
      {flash && <div class="mx-auto w-full max-w-xl px-5 py-4">{flash}</div>}
      {drawing && (
        <article class={isLong ? "bg-base-300" : "flex min-h-svh items-center bg-base-300"}>
          {/* The cake has it on it. */}
          {opening !== "cake" && <h1 class="sr-only">{page.title || page.senderName}</h1>}
          {sheets()}
        </article>
      )}
      <Replies {...props} music={isLong ? null : props.music} replies={replies} isPlain={drawing !== undefined} before={parts.length > 0 ? parts.map(({ node }) => node) : undefined} />
    </>
  );
  if (!opening) return inside;
  const ground = drawing && envelopeSheet(drawing);
  const { people } = shown.names;
  const initials = people ? people.split("&").slice(0, 2).flatMap((name) => [...name.trim()].slice(0, 1)).join(" & ") : null;
  return (
    <>
      {opening === "cake" ? <CakeStage {...props} ground="bg-base-200" title="" /> : <EnvelopeStage {...props} ground="pb-10" scene={ground && <div class="envelope-ground" aria-hidden="true" data-depth><Drawing sheet={ground} {...shown} isLong /></div>} title={people} seal={<span class="envelope-initials">{initials ?? <Bloom />}</span>} />}
      <div id="inside" data-opened>{inside}</div>
    </>
  );
}
