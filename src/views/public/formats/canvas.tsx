import type { Child } from "hono/jsx";
import { decorPicture } from "../../../domain/design/decor";
import { COUNTDOWN_UNITS, timeLeft } from "../../../domain/design/event";
import { type CardDesign, type DesignElement, fillText, type Names, type Sheet } from "../../../domain/design/model";
import { elementsOn } from "../../../domain/design/sheets";
import { curveOf, drawingOf, elementDomId, entranceOf, isLetters, letterPieces, sheetDomId, WEATHER_PIECES } from "../../../domain/design/style";
import type { ButtonLinks, FormatProps } from "./kit";
import { Replies } from "./kit";

type Shown = { names: Names; links: ButtonLinks; now: string };

/** A button nobody can use and a countdown that is over are not on the card at all. */
const isShown = (element: DesignElement, { names, links, now }: Shown) => (element.type === "button" ? links[element.does] !== undefined : element.type !== "countdown" || timeLeft(names.event, Date.parse(now)) !== null);

function Inside({ element, ...shown }: { element: DesignElement } & Shown): Child {
  const { names, links, now } = shown;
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
      return <img class="dz-in" data-type="decor" src={decorPicture(element.name)} alt="" />;
    case "button": {
      const href = links[element.does];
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
    <div class="dz mx-auto shrink-0 shadow-xl" id={sheetDomId(sheet.id)} data-playing>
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
      <div class="sheets-nav hidden h-15 items-center justify-center gap-3">
        <button type="button" data-step="-1" class="btn btn-circle btn-secondary btn-sm" aria-label={m.previous}>
          <Arrow d="m15 18-6-6 6-6" />
        </button>
        <span class="min-w-12 text-center text-sm tabular-nums" dir="ltr" aria-live="polite" data-sheet-count>{`1 / ${count}`}</span>
        <button type="button" data-step="1" class="btn btn-circle btn-secondary btn-sm" aria-label={m.next}>
          <Arrow d="m9 18 6-6-6-6" />
        </button>
      </div>
    </div>
  );
}
const Arrow = ({ d }: { d: string }) => (
  <svg class="size-4 rtl:rotate-180" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

/** T-103, T-112: a page its owner drew. What else they filled in, and the forms, follow below it. */
export function CanvasFormat(props: FormatProps) {
  const { page, flash, drawing, names, links, now } = props;
  // The samples start with the message on the card, and a guest should not read it twice.
  const message = page.message.trim();
  const isDrawn = message !== "" && drawing && elementsOn(drawing).some((element) => element.type === "text" && element.text.includes(message));
  const shown = { names, links, now };
  const counts = drawing && elementsOn(drawing).some(({ type }) => type === "countdown");
  const [first] = drawing?.sheets ?? [];
  const parts = props.parts.filter(({ name }) => !(isDrawn && name === "message") && !(counts && name === "countdown"));
  return (
    <>
      {/* Above the drawing: that is where the page opens again after an answer. */}
      {flash && <div class="mx-auto w-full max-w-xl px-5 py-4">{flash}</div>}
      {drawing && (
        <article class="flex min-h-svh items-center bg-base-300">
          <h1 class="sr-only">{page.title || page.senderName}</h1>
          {first && drawing.sheets.length === 1 ? <Drawing sheet={first} {...shown} /> : <Sheets card={drawing} m={props.m} {...shown} />}
        </article>
      )}
      <Replies {...props} isPlain={drawing !== undefined} before={parts.length > 0 ? parts.map(({ node }) => node) : undefined} />
    </>
  );
}
