import { aboutOf, factsOf, firstEvent, peopleOf, personsOf } from "../../domain/design/event";
import { fontSheet } from "../../domain/design/fonts";
import { type CardDesign, type Flow, fontsIn, type Names, type Opening } from "../../domain/design/model";
import { coupleOf, ownSamplesIn, type Sample, sampleDesign } from "../../domain/design/samples";
import { longDesign } from "../../domain/design/sections";
import { cardOf, elementsOn, longCardOf, withFlow, withOpening } from "../../domain/design/sheets";
import { designCss } from "../../domain/design/style";
import { OCCASIONS, type Occasion } from "../../domain/occasions";
import { defaultTitle } from "../../i18n/default-titles";
import { loadDesignTexts } from "../../i18n/design-texts";
import type { Locale } from "../../i18n/locales";
import { Drawing } from "../../views/public/formats/canvas";
import { demoPage } from "./demo-page";

/** A design as someone would find it in the editor, in the visitor's language. Its ids are the same every time, so its style sheet can be fetched on its own. */
export async function demoDesign(occasion: Occasion, sample: Sample, locale: Locale, { flow, opening }: { flow?: Flow | undefined; opening?: Opening | undefined } = {}): Promise<CardDesign> {
  const { dear, dearYou, buttonWords } = await loadDesignTexts(locale);
  const { page } = demoPage(occasion, "canvas", locale, new Date(0).toISOString());
  const words = { title: page.title, message: page.message, dear, you: dearYou, locale };
  const base = OCCASIONS[occasion].kind === "invitation"
    ? longCardOf(...longDesign(sample, { title: defaultTitle(locale, occasion), dear, you: dearYou, locale, people: "", about: aboutOf(occasion), opening: page.openingText || page.message, closing: page.closingText, buttons: buttonWords, does: "rsvp" }))
    : flow === "book" || flow === "fold" ? cardOf(...coupleOf(sample, words)) : cardOf(sampleDesign(sample, words));
  const card = withOpening(withFlow(base, flow ?? base.flow), opening ?? null);
  return {
    ...card,
    // An empty frame is for the owner; a visitor sees the card without it.
    sheets: card.sheets.map((sheet, at) => ({ ...sheet, id: `${sample}${at}`, elements: sheet.elements.flatMap((element, index) => (element.type === "photo" && !element.asset ? [] : [{ ...element, id: `${sample}${at}-${index}` }])) })),
  };
}

async function tilesOf(occasion: Occasion, locale: Locale, now: string) {
  const { page, content, guest } = demoPage(occasion, "canvas", locale, now);
  const event = firstEvent(content.events);
  const names: Names = { guest, sender: page.senderName, people: peopleOf(content.people, occasion), persons: personsOf(content.people, occasion), event: event && factsOf(event, locale) };
  const cards = await Promise.all(ownSamplesIn(occasion, locale).map(async (sample) => {
    const card = await demoDesign(occasion, sample, locale);
    // Only its first sheet, as it is on a card of one.
    return { sample, card: { ...card, flow: "swipe" as const, size: "tall" as const, sheets: card.sheets.slice(0, 1) } };
  }));
  return { names, cards };
}

export type DesignTile = { sample: Sample; name: string; picture: unknown };

/** The first sheet of every design made for an occasion, standing still. */
export async function designTiles(occasion: Occasion, locale: Locale, now: string) {
  const [{ names, cards }, { samples }] = await Promise.all([tilesOf(occasion, locale, now), loadDesignTexts(locale)]);
  return {
    styles: ["/assets/design.css", ...new Set(cards.flatMap(({ card }) => fontsIn(elementsOn(card)).map(fontSheet))), `/demo/designs/${occasion}.${locale}.css`],
    tiles: cards.map(({ sample, card }) => ({ sample, name: samples[sample], picture: card.sheets[0] ? <Drawing sheet={card.sheets[0]} names={names} links={{ open: "#", rsvp: "#" }} now={now} isStill /> : null })),
  };
}

/** What the tiles look like. The catalog is cached for everybody, so this cannot be in the page itself. */
export async function designTilesCss(occasion: Occasion, locale: Locale, now: string): Promise<string> {
  const { names, cards } = await tilesOf(occasion, locale, now);
  return [...cards.map(({ card }) => designCss(card, names)), "[data-design-tile] .dz{width:100%}"].join("");
}
