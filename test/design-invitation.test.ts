import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { contrast, designIssues } from "../src/domain/design/checks";
import { withStyleOf } from "../src/domain/design/edit";
import { factsOf, peopleOf, timeLeft, unitNames } from "../src/domain/design/event";
import { BUTTON_ACTIONS, type Design, designSchema, type DesignElement, fillText, type Names, newButton, newCountdown, newText, PEOPLE_TOKEN } from "../src/domain/design/model";
import { blankDesign, restyle, sampleDesign, samplesFor, SAMPLES } from "../src/domain/design/samples";
import { pageCss } from "../src/domain/design/palette";
import { cardOf } from "../src/domain/design/sheets";
import { buttonStyle, fittedSize } from "../src/domain/design/style";
import { isOccasion, OCCASIONS } from "../src/domain/occasions";
import { defaultTitle } from "../src/i18n/default-titles";
import { loadDesignTexts } from "../src/i18n/design-texts";
import { LOCALE_CODES } from "../src/i18n/locales";
import { createHarness, outcome, previewOf, type Harness } from "./harness";

let h: Harness;
const SLOW_MS = 60_000;
setDefaultTimeout(SLOW_MS);
beforeAll(async () => {
  h = await createHarness();
}, SLOW_MS);
afterAll(async () => {
  await h.dispose();
}, SLOW_MS);

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1]);
const event = { startsAt: "2027-02-13T09:00", endsAt: "2027-02-13T11:00", timezone: "Asia/Jakarta", venueName: "Gedung Kencana", title: "Resepsi", address: "Jalan Melati 5" };
const at = { x: 200, y: 700, w: 600, h: 120 };
const INVITATIONS = Object.keys(OCCASIONS).filter(isOccasion).filter((occasion) => OCCASIONS[occasion].kind === "invitation");

describe("T-112 what an invitation says on its drawing", () => {
  const person = (role: string, fullName: string, nickname: string | null = null) => ({ role, fullName, nickname });

  test("the people it is about, by the name they go by", () => {
    expect(peopleOf([person("groom", "Dimas Prakoso", "Dimas"), person("bride", "Rani Larasati")], "wedding")).toBe("Dimas & Rani Larasati");
    expect(peopleOf([person("child", "Zahra"), person("host", "Bapak Budi")], "aqiqah")).toBe("Zahra");
    expect(peopleOf([person("host", "Bapak Budi")], "aqiqah")).toBe("Bapak Budi");
    expect(peopleOf([person("partner", "A"), person("partner", "B"), person("partner", "C")], "anniversary")).toBe("A, B & C");
    expect(peopleOf([], "wedding")).toBe("");
  });

  test("date, hours and place in the language of the page", () => {
    const facts = factsOf(event, "id");
    expect(facts).toMatchObject({ date: "Sabtu, 13 Februari 2027", time: "09.00–11.00 WIB", place: "Gedung Kencana", startsAt: "2027-02-13T02:00:00.000Z", units: ["hari", "jam", "menit", "detik"] });
    expect(factsOf({ ...event, endsAt: null }, "id").time).toBe("09.00 WIB");
    for (const locale of LOCALE_CODES) expect(unitNames(locale).every((unit) => unit.length > 0 && !/\d/.test(unit))).toBe(true);
    expect(timeLeft(facts, Date.parse("2027-02-12T01:59:59.000Z"))).toEqual({ days: 1, hours: 0, minutes: 0, seconds: 1 });
    expect(timeLeft(facts, Date.parse("2027-02-13T02:00:00.000Z"))).toBeNull();
  });

  test("a name that looks like a token is not filled in again", () => {
    expect(fillText({ text: "{{guest}} {{place}}", noGuest: "" }, { guest: "{{place}}", sender: "", event: factsOf(event, "id") })).toBe("{{place}} Gedung Kencana");
    expect(fillText({ text: "{{date}}{{time}}{{place}}{{people}}", noGuest: "" }, { guest: null, sender: "" })).toBe("");
  });

  test("long names and long button words get smaller letters", () => {
    const title = newText({ ...at, text: PEOPLE_TOKEN, size: 110 });
    const names = (people: string): Names => ({ guest: null, sender: "", people });
    expect(fittedSize(title, names("Rani & Dimas"))).toBe(110);
    expect(fittedSize(title, names("Raden Ajeng Larasati Kusumaningrum & Dimas Prakoso Wijaya"))).toBeLessThan(110);
    const size = (text: string) => Number.parseFloat(buttonStyle(newButton({ ...at, does: "rsvp", text, size: 60 })).fontSize ?? "");
    expect(size("Datang")).toBeGreaterThan(size("Beri tahu kami apakah kamu bisa datang"));
  });

  test("a style goes from button to button, what it says and does stays", () => {
    const from = newButton({ ...at, does: "map", text: "Peta", round: 0, color: "#111111" });
    expect(withStyleOf(newButton({ ...at, does: "rsvp", text: "Hadir" }), from)).toMatchObject({ does: "rsvp", text: "Hadir", round: 0, color: "#111111" });
    expect(withStyleOf(newCountdown(at), from)).toMatchObject({ type: "countdown", round: 40 });
  });

  test("warns about a button that leads nowhere, says nothing or cannot be read", () => {
    const codes = (element: DesignElement, missing: "rsvp"[] = []) => designIssues({ ...blankDesign(), elements: [element] }, { photoWidths: new Map(), missing: new Set(missing) }).map(({ code }) => code);
    const button = newButton({ ...at, does: "rsvp", text: "Hadir" });
    expect(codes(button)).toEqual([]);
    expect(codes(button, ["rsvp"])).toEqual(["dead_button"]);
    expect(codes({ ...button, text: " " })).toEqual(["empty_text"]);
    expect(codes({ ...button, color: "#3b3550" })).toEqual(["low_contrast"]);
    expect(codes(newCountdown({ ...at, paint: null, color: "#fefefe" }))).toEqual(["low_contrast"]);
  });

  test("every sample fits every invitation in every language, and stays readable in another style", async () => {
    for (const locale of LOCALE_CODES) {
      const { dear, dearYou, buttonWords } = await loadDesignTexts(locale);
      expect(BUTTON_ACTIONS.every((does) => buttonWords[does].length <= 40)).toBe(true);
      for (const occasion of INVITATIONS)
        for (const sample of samplesFor(occasion)) {
          const words = { title: defaultTitle(locale, occasion), message: "", dear, you: dearYou, locale, invite: { people: "", button: { does: "rsvp" as const, text: buttonWords.rsvp } } };
          const design: Design = designSchema.parse(sampleDesign(sample, words));
          const warned = (each: Design) => designIssues(each, { photoWidths: new Map() }).filter(({ code }) => code !== "empty_frame");
          expect({ locale, occasion, sample, warned: warned(design) }).toEqual({ locale, occasion, sample, warned: [] });
          // One below the other, the button last.
          const stack = design.elements.filter((element) => "font" in element);
          expect(stack.at(-1)?.type).toBe("button");
          for (const [index, element] of stack.entries()) {
            const next = stack[index + 1];
            if (next) expect(next.y).toBeGreaterThanOrEqual(element.y + element.h - 1);
          }
          if (occasion === "wedding") for (const to of SAMPLES) expect(warned(designSchema.parse(restyle(design, to, locale)))).toEqual([]);
        }
    }
  });
});

const drawing = (...elements: DesignElement[]) => cardOf({ ...blankDesign(), elements });
const allButtons = BUTTON_ACTIONS.map((does, index) => newButton({ ...at, y: 200 + index * 150, does, text: `Tombol ${does}` }));

async function invitation(slug: string) {
  const cookie = await h.signUp(`${slug}@example.com`);
  const editor = await h.createPage(cookie, "wedding", slug);
  const send = (path: string, json: unknown, method = "POST") => h.request(`${editor}${path}`, { method, cookie, json: json as Record<string, unknown> });
  expect(await outcome(send("/format", { format: "canvas" }, "PUT"))).toBe("ok");
  let lockVersion = 0;
  const draw = async (...elements: DesignElement[]) => expect(await outcome(send("/design", { lockVersion: lockVersion++, design: drawing(...elements) }, "PUT"))).toBe("ok");
  const fill = async () => {
    for (const [role, fullName] of [["groom", "Dimas"], ["bride", "Rani"]]) expect(await outcome(send("/people", { role, fullName }))).toBe("ok");
    expect(await outcome(send("/events", { ...event, title: "Resepsi", address: "Jalan Melati 5" }))).toBe("ok");
  };
  const publish = async () => {
    await h.db.prepare("UPDATE pages SET granted_items = '{\"invitation\":1}' WHERE slug = ?").bind(slug).run();
    return outcome(send("/publish", {}));
  };
  const read = async () => (await (await h.request(`/u/${slug}`)).text()).replace(/<\/?span>/g, "");
  return { cookie, editor, send, draw, fill, publish, read };
}
const buttonTo = (html: string, does: string) => new RegExp(`<a class="dz-in" data-type="button" dir="auto" href="([^"]+)"[^>]*>\\s*Tombol ${does}`).exec(html)?.[1];

describe("T-112 an invitation drawn by its owner", () => {
  test("it goes out with a drawing, people and an event, and its buttons lead somewhere", async () => {
    const { draw, fill, publish, read, send } = await invitation("undangan-kanvas");
    await fill();
    expect(await publish()).toBe("needs_design");
    await draw(newText({ ...at, y: 100, text: "{{people}} | {{date}} | {{time}} | {{place}}", enter: "none" }), newCountdown({ ...at, y: 1000 }), ...allButtons);
    expect(await publish()).toBe("ok");
    const html = await read();
    expect(html).toContain("Dimas &amp; Rani | Sabtu, 13 Februari 2027 | 09.00–11.00 WIB | Gedung Kencana");
    expect(html).toContain('data-countdown="2027-02-13T02:00:00.000Z"');
    expect(html.match(/data-countdown=/g)).toHaveLength(1);
    expect(buttonTo(html, "rsvp")).toBe("#rsvp");
    expect(html).toContain('id="rsvp"');
    expect(buttonTo(html, "map")).toContain("https://www.google.com/maps/search/?api=1&amp;query=Gedung%20Kencana");
    expect((await h.request(buttonTo(html, "calendar") ?? "")).headers.get("content-type")).toContain("text/calendar");
    // Nobody gave an account to send a gift to.
    expect(buttonTo(html, "gifts")).toBeUndefined();
    await send("/gifts", { kind: "bank", provider: "BCA", accountNumber: "123", holderName: "Dimas" });
    expect(buttonTo(await read(), "gifts")).toBe("#gifts");
    // Nothing on the drawing catches the tap meant for a button.
    expect(html.match(/data-through/g)).toHaveLength(2);
  });

  test("a hidden form has no button, and a countdown that is over is gone", async () => {
    const { draw, fill, publish, read } = await invitation("undangan-lewat");
    await fill();
    await draw(newCountdown(at), ...allButtons);
    expect(await publish()).toBe("ok");
    await h.db.prepare("UPDATE pages SET hidden_parts = '[\"rsvp\"]' WHERE slug = 'undangan-lewat'").run();
    await h.db.prepare("UPDATE page_events SET starts_at = '2020-01-01T09:00', ends_at = NULL WHERE page_id = (SELECT id FROM pages WHERE slug = 'undangan-lewat')").run();
    const html = await read();
    expect(buttonTo(html, "rsvp")).toBeUndefined();
    expect(html).not.toContain("data-countdown");
  });

  test("an event for invited guests only is not told to others", async () => {
    const { draw, fill, publish, read } = await invitation("undangan-rahasia");
    await fill();
    await draw(newText({ ...at, y: 100, text: "Di {{place}}", enter: "none" }), ...allButtons);
    expect(await publish()).toBe("ok");
    await h.db.prepare("UPDATE page_events SET is_private = 1 WHERE page_id = (SELECT id FROM pages WHERE slug = 'undangan-rahasia')").run();
    const html = await read();
    expect(html).not.toContain("Gedung Kencana");
    expect(buttonTo(html, "map")).toBeUndefined();
    expect(buttonTo(html, "calendar")).toBeUndefined();
  });

  test("the preview shows the buttons before the forms work", async () => {
    const { cookie, editor, draw, fill } = await invitation("undangan-pratinjau");
    await draw(...allButtons);
    const before = await (await h.request(previewOf(editor), { cookie })).text();
    expect(buttonTo(before, "rsvp")).toBe("#rsvp");
    expect(buttonTo(before, "map")).toBeUndefined();
    await fill();
    expect(buttonTo(await (await h.request(previewOf(editor), { cookie })).text(), "map")).toContain("google.com/maps");
  });

  test("a link preview with an old date is thrown away", async () => {
    const { cookie, editor, draw, fill, send } = await invitation("undangan-tautan");
    await draw(newText({ ...at, text: "{{date}}" }));
    const stored = async () => (await h.db.prepare("SELECT picture_key AS key FROM page_designs JOIN pages ON pages.id = page_id WHERE slug = 'undangan-tautan'").first<{ key: string | null }>())?.key ?? null;
    const picture = async () => {
      const form = new FormData();
      form.set("file", new File([JPEG], "card.jpg"));
      expect(await outcome(h.request(`${editor}/design/picture`, { method: "PUT", cookie, multipart: form }))).toBe("ok");
      return stored();
    };
    const first = await picture();
    expect(first).not.toBeNull();
    await fill();
    expect(await stored()).toBeNull();
    expect(await h.media.get(`design/${first}`)).toBeNull();
    // What is not on the drawing leaves it alone.
    const second = await picture();
    await send("/gifts", { kind: "bank", provider: "BCA", accountNumber: "123", holderName: "Dimas" });
    expect(await stored()).toBe(second);
    const { id } = await h.db.prepare("SELECT id FROM page_events WHERE page_id = (SELECT id FROM pages WHERE slug = 'undangan-tautan')").first<{ id: number }>() ?? { id: 0 };
    expect(await outcome(h.request(`${editor}/events/${id}`, { method: "DELETE", cookie }))).toBe("ok");
    expect(await stored()).toBeNull();
  });
});

describe("T-112 what follows below a drawing", () => {
  test("takes its colors and stays readable", () => {
    for (const sample of SAMPLES) {
      const css = pageCss(cardOf(sampleDesign(sample, { title: "Rani", message: "Hai", dear: "Untuk", you: "", locale: "id" })));
      const color = (name: string) => new RegExp(`--color-${name}:(#[0-9a-f]{6})`).exec(css)?.[1] ?? "";
      for (const [ground, words] of [["base-100", "base-content"], ["base-100", "primary"], ["primary", "primary-content"], ["base-100", "error"]] as const) expect(contrast(color(ground), color(words))).toBeGreaterThanOrEqual(4.5);
    }
  });

  test("the thanks for an answer stands above the drawing, where the page opens", async () => {
    const { draw, fill, publish } = await invitation("undangan-jawab");
    await fill();
    await draw(...allButtons);
    expect(await publish()).toBe("ok");
    const html = await (await h.request("/u/undangan-jawab?msg=ok_rsvp")).text();
    expect(html.indexOf("alert-success")).toBeGreaterThan(0);
    expect(html.indexOf("alert-success")).toBeLessThan(html.indexOf('class="dz '));
    expect(html).toContain('data-body="plain"');
  });
});
