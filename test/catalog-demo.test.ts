import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { demoPage } from "../src/modules/demo/demo-page";
import { contentOf } from "../src/domain/occasion-content";
import { isOccasion, OCCASIONS, type Occasion } from "../src/domain/occasions";
import { formatChoices } from "../src/domain/page-formats";
import { publishBlockers } from "../src/domain/page-rules";
import { PAGE_THEME_NAMES } from "../src/domain/themes";
import { ownSamples } from "../src/domain/design/samples";
import { loadDesignTexts } from "../src/i18n/design-texts";
import { LOCALE_CODES } from "../src/i18n/locales";
import { demoTexts } from "../src/i18n/demo-texts";
import { siteMessages } from "../src/i18n/site-messages";
import { publicMessages } from "../src/i18n/public-messages";
import { existsSync, readFileSync } from "node:fs";
import { DEMO_MUSIC, DEMO_PHOTOS } from "../src/modules/demo/samples";
import { createHarness, previewOf, type Harness } from "./harness";

let h: Harness;
const SLOW_MS = 60_000;
setDefaultTimeout(SLOW_MS);
beforeAll(async () => {
  h = await createHarness();
}, SLOW_MS);
afterAll(async () => {
  await h.dispose();
}, SLOW_MS);

const occasions = Object.keys(OCCASIONS).filter(isOccasion);
const NOW = "2027-01-10T03:00:00.000Z";
const text = async (path: string) => (await h.visit(path)).text();

describe("T-034 demo pages", () => {
  test.each(occasions)("%s: the sample is complete enough to publish and only uses its own details", (occasion: Occasion) => {
    for (const locale of LOCALE_CODES) {
      const { page, content, media } = demoPage(occasion, formatChoices(occasion)[0] ?? "scroll", locale, NOW);
      expect(publishBlockers({ kind: page.kind, peopleCount: content.people.length, eventCount: content.events.length, senderName: page.senderName, message: page.message })).toEqual([]);
      for (const key of Object.keys(page.details)) expect(contentOf(occasion).details as readonly string[]).toContain(key);
      for (const { storageKey } of media.photos) expect(existsSync(`public${storageKey.replace(/\?.*$/, "")}`)).toBe(true);
      for (const { startsAt } of content.events) expect(startsAt > NOW).toBe(true);
    }
  });

  test("every language fills in every sample text, with its own words and no gaps", () => {
    const shape = (value: unknown): unknown => (typeof value === "string" ? value.split("\n").length : Array.isArray(value) ? value.map(shape) : Object.fromEntries(Object.entries(value as object).map(([key, child]) => [key, shape(child)])));
    for (const locale of LOCALE_CODES) {
      expect(shape(demoTexts(locale))).toEqual(shape(demoTexts("id")));
      if (locale !== "en") expect(demoPage("wedding", "scroll", locale, NOW).page.senderName).not.toBe(demoTexts("en").wedding.sender);
      for (const occasion of occasions) {
        const { page, content } = demoPage(occasion, "scroll", locale, NOW);
        expect(page.title).not.toBe("");
        for (const event of content.events) expect(event.venueName).not.toBe("");
        for (const story of content.stories) expect(story.happenedOn).not.toBeNull();
      }
    }
  });

  test("every occasion opens in each format it offers, without touching the database", async () => {
    for (const occasion of occasions) {
      for (const format of formatChoices(occasion)) {
        const res = await h.request(`/demo/${occasion}/jawa/${format}?lang=id`);
        expect(res.status).toBe(200);
        expect(await res.text()).toContain(`data-format="${format}"`);
      }
    }
    expect(await h.db.prepare("SELECT count(*) AS n FROM pages").first<{ n: number }>()).toEqual({ n: 0 });
  });

  test("the Javanese theme sends on nobles for a couple and clowns for everyone else", async () => {
    // The nobles come back at the end of every page, so count the cover's own pair.
    const puppets = async (path: string) => (await text(path)).match(/class="wayang wayang-(left|right)"/g)?.length;
    expect(await puppets("/demo/wedding/jawa/scroll")).toBe(4);
    expect(await text("/demo/birthday/jawa/poster")).toContain("#2f5d4a");
    expect(await text("/demo/wedding/jawa/scroll")).not.toContain("#2f5d4a");
    expect(await text("/demo/wedding/roses/scroll")).not.toContain("wayang-body");
    // A wedding is told apart by its occasion, and strews jasmine where the others have fireflies.
    expect(await text("/demo/wedding/jawa/scroll")).toMatch(/data-occasion="wedding"[\s\S]*data-motion="fall"/);
    expect(await text("/demo/birthday/jawa/poster")).toContain('data-motion="glow"');
  });

  test("the rose gate has its own inside, with doves for a couple and butterflies for everyone else", async () => {
    const wedding = await text("/demo/wedding/roses/scroll");
    expect(wedding.match(/class="dove"/g)?.length).toBe(2);
    expect(wedding).not.toContain('class="butterfly');
    for (const part of ['data-frame="rose-arch"', "page-stage", 'class="vine"', "bloom-6"]) expect(wedding).toContain(part);
    const birthday = await text("/demo/birthday/roses/poster");
    expect(birthday).toContain('class="butterfly');
    expect(birthday).not.toContain('class="dove"');
    expect(birthday).toContain('data-frame="rose-');
  });

  test("the balloon party tops the cake with rings for a wedding, and candles and poppers for everyone else", async () => {
    const wedding = await text("/demo/wedding/party/scroll");
    for (const part of ['data-frame="party-balloon"', 'class="topper"', 'class="burst"']) expect(wedding).toContain(part);
    for (const part of ['class="flame', 'class="popper"']) expect(wedding).not.toContain(part);
    const birthday = await text("/demo/birthday/party/poster");
    for (const part of ['data-frame="party-garland"', 'class="flame', 'class="popper"']) expect(birthday).toContain(part);
    // Whatever follows the cover stays hidden until it is opened, so the confetti has to come first.
    expect(wedding.indexOf('class="burst"')).toBeLessThan(wedding.indexOf("data-cover"));
    // The confetti for the moment of opening belongs to this theme alone.
    expect(await text("/demo/wedding/roses/scroll")).not.toContain('class="burst"');
  });

  test("the Balinese gate has dancers with offerings for a couple, and the Barong only on merry days", async () => {
    const wedding = await text("/demo/wedding/bali/scroll");
    expect(wedding.match(/class="gate-half"/g)?.length).toBe(2);
    for (const part of ['data-frame="bali-gate"', 'class="dancer"', 'class="smoke"', 'class="valance"', "data-tour-rooms"]) expect(wedding).toContain(part);
    expect(wedding).not.toContain('class="barong"');
    expect(await text("/demo/birthday/bali/poster")).toContain('class="barong"');
    const eid = await text("/demo/eid_fitr/bali/fold");
    expect(eid).toContain('class="fan"');
    for (const part of ['class="barong"', 'class="smoke"']) expect(eid).not.toContain(part);
  });

  test("two Malay kites meet over a couple; others get one great kite with a drummer or, for Eid, oil lamps", async () => {
    const scene = async (path: string) => (await text(path)).split('id="inside"')[0] ?? "";
    const kites = (html: string) => html.match(/class="wau step-/g)?.length;
    const wedding = await scene("/demo/wedding/melayu/scroll");
    expect(kites(wedding)).toBe(2);
    for (const part of ['data-frame="melayu-gate"', 'class="manggar', 'class="flyer"']) expect(wedding).toContain(part);
    expect(wedding).not.toContain('class="rebana"');
    expect(await text("/demo/birthday/melayu/poster")).toContain('class="rebana"');
    const eid = await text("/demo/eid_fitr/melayu/fold");
    expect(eid).toContain('class="pelita');
    for (const part of ['class="rebana"', 'class="manggar']) expect(eid).not.toContain(part);
  });

  test("the Japanese bridge carries a couple with cranes, the lucky cat, or a girl with an umbrella", async () => {
    const wedding = await text("/demo/wedding/japan/scroll");
    for (const part of ['data-frame="japan-window"', 'class="blade"', 'class="crane-land"', 'class="wagasa-hold"', 'class="valance"', "page-stage"]) expect(wedding).toContain(part);
    expect(wedding).not.toContain('class="paw"');
    const birthday = await text("/demo/birthday/japan/story");
    for (const part of ['class="paw"', 'class="carp']) expect(birthday).toContain(part);
    expect(birthday).not.toContain('class="crane-land"');
    const eid = await text("/demo/eid_fitr/japan/fold");
    expect(eid).toContain('class="wagasa-turn"');
    for (const part of ['class="paw"', 'class="crane-land"']) expect(eid).not.toContain(part);
  });

  test("the Chinese moon carries dragon and phoenix, the lion of new year, a dragon dance, or children with lanterns", async () => {
    const wedding = await text("/demo/wedding/china/scroll");
    for (const part of ['data-frame="china-lantern"', 'class="purnama"', 'class="papercut"', 'class="naga"', 'class="fenghuang"', 'class="valance"', "page-stage"]) expect(wedding).toContain(part);
    const newYear = await text("/demo/lunar_new_year/china/sheet");
    for (const part of ['class="barongsai"', 'class="petasan"']) expect(newYear).toContain(part);
    const birthday = await text("/demo/birthday/china/story");
    expect(birthday).toContain('class="liong"');
    const eid = await text("/demo/eid_fitr/china/fold");
    expect(eid).toContain('class="galah"');
    for (const other of [newYear, birthday, eid]) expect(other).not.toContain('class="naga"');
    for (const part of ['class="barongsai"', 'class="liong"']) expect(eid).not.toContain(part);
  });

  test("the Korean hall holds a couple before peonies, a farmers' band, or two girls on a seesaw", async () => {
    const wedding = await text("/demo/wedding/korea/scroll");
    for (const part of ['data-frame="korea-gate"', 'class="daun-sekat"', 'class="hormat"', 'class="valance"', "page-stage"]) expect(wedding).toContain(part);
    const birthday = await text("/demo/birthday/korea/story");
    expect(birthday).toContain('class="sangmo"');
    const eid = await text("/demo/eid_fitr/korea/fold");
    expect(eid).toContain('class="papan"');
    for (const other of [birthday, eid]) expect(other).not.toContain('class="hormat"');
    expect(eid).not.toContain('class="sangmo"');
  });

  test("the Indian pavilion holds a couple with garlands, an elephant with a rider, or a peacock", async () => {
    const wedding = await text("/demo/wedding/india/scroll");
    for (const part of ['data-frame="india-balcony"', 'class="tirai-bunga"', 'class="kalung"', 'class="valance"', "page-stage"]) expect(wedding).toContain(part);
    const birthday = await text("/demo/birthday/india/story");
    expect(birthday).toContain('class="penumpang"');
    const eid = await text("/demo/eid_fitr/india/fold");
    expect(eid).toContain('class="ekor-merak"');
    for (const other of [birthday, eid]) expect(other).not.toContain('class="kalung"');
    expect(eid).not.toContain('class="penumpang"');
  });

  test("the Arab gate shows a mosque to Muslim occasions only", async () => {
    const wedding = await text("/demo/wedding/arab/scroll");
    for (const part of ['data-frame="arab-gate"', 'class="ubin"', 'class="sabit"', 'class="valance"', "page-stage"]) expect(wedding).toContain(part);
    const birthday = await text("/demo/birthday/arab/story");
    expect(birthday).toContain('class="permadani"');
    const christmas = await text("/demo/christmas/arab/fold");
    expect(christmas).toContain('class="unta"');
    const mosque = 'class="kubah-masjid"';
    for (const other of [wedding, birthday, christmas]) expect(other).not.toContain(mosque);
    for (const path of ["/demo/eid_fitr/arab/fold", "/demo/aqiqah/arab/sheet", "/demo/khitanan/arab/sheet"]) expect(await text(path)).toContain(mosque);
  });

  test("the Portuguese panel has a couple, a tram or a cockerel in front of it", async () => {
    const wedding = await text("/demo/wedding/portugal/scroll");
    for (const part of ['data-frame="lisboa-panel"', 'visibility="hidden" class="ubin-polos"', 'class="hati-viana"', 'class="valance"', "page-stage"]) expect(wedding).toContain(part);
    const birthday = await text("/demo/birthday/portugal/story");
    const eid = await text("/demo/eid_fitr/portugal/fold");
    const tram = 'class="trem"';
    const cockerel = 'class="jago"';
    expect(birthday).toContain(tram);
    expect(eid).toContain(cockerel);
    for (const other of [wedding, eid]) expect(other).not.toContain(tram);
    for (const other of [wedding, birthday]) expect(other).not.toContain(cockerel);
  });

  test("the Mexican gate has hummingbirds, a piñata or a dancer under its paper", async () => {
    const wedding = await text("/demo/wedding/mexico/scroll");
    for (const part of ['data-frame="mexico-gate"', 'visibility="hidden" class="guntingan"', 'class="kolibri"', 'class="valance"', "page-stage"]) expect(wedding).toContain(part);
    const birthday = await text("/demo/birthday/mexico/story");
    const eid = await text("/demo/eid_fitr/mexico/fold");
    const pinata = 'class="pinata"';
    const dancer = 'class="penari-jalisco"';
    expect(birthday).toContain(pinata);
    expect(eid).toContain(dancer);
    for (const other of [wedding, eid]) expect(other).not.toContain(pinata);
    for (const other of [wedding, birthday]) expect(other).not.toContain(dancer);
  });

  test("the tower of Paris has a rose arch, a merry-go-round or a cyclist before it", async () => {
    const wedding = await text("/demo/wedding/france/scroll");
    for (const part of ['data-frame="paris-metro"', 'class="menara menara-1"', 'class="tonnelle"', 'class="valance"', "page-stage"]) expect(wedding).toContain(part);
    const birthday = await text("/demo/birthday/france/story");
    const eid = await text("/demo/eid_fitr/france/fold");
    const horse = 'class="kuda-putar';
    const cyclist = 'class="kayuh"';
    expect(birthday).toContain(horse);
    expect(eid).toContain(cyclist);
    for (const other of [wedding, eid]) expect(other).not.toContain(horse);
    for (const other of [wedding, birthday]) expect(other).not.toContain(cyclist);
  });

  test("the snow globe holds the dressed tree at Christmas only", async () => {
    const wedding = await text("/demo/wedding/alpine/scroll");
    for (const part of ['data-frame="alpin-cuckoo"', 'class="bola-salju"', 'class="valance"', "page-stage"]) expect(wedding).toContain(part);
    const christmas = await text("/demo/christmas/alpine/fold");
    const eid = await text("/demo/eid_fitr/alpine/fold");
    const tree = 'class="pohon-natal"';
    // One deer stands in the ending of every page; the globe adds two more
    const deer = (page: string) => page.split('class="rusa-angguk"').length - 1;
    expect(christmas).toContain(tree);
    for (const other of [wedding, eid]) expect(other).not.toContain(tree);
    expect([wedding, christmas, eid].map(deer)).toEqual([1, 1, 3]);
  });

  test("caps are thrown at a graduation only", async () => {
    const graduation = await text("/demo/graduation/campus/story");
    for (const part of ['data-frame="kampus-ijazah"', 'class="buka-buku"', 'class="gedung-pop"', 'class="valance"']) expect(graduation).toContain(part);
    const wedding = await text("/demo/wedding/campus/scroll");
    const birthday = await text("/demo/birthday/campus/story");
    const eid = await text("/demo/eid_fitr/campus/fold");
    const caps = 'class="toga-lempar';
    const rocket = 'class="roket-pensil"';
    expect(graduation).toContain(caps);
    expect(birthday).toContain(rocket);
    expect(wedding).toContain('class="hati-buku');
    expect(wedding).toContain("page-stage");
    for (const other of [wedding, birthday, eid]) expect(other).not.toContain(caps);
    for (const other of [wedding, graduation, eid]) expect(other).not.toContain(rocket);
  });

  test("the fuse is lit on merry occasions only", async () => {
    const newYear = await text("/demo/new_year/fireworks/story");
    const wedding = await text("/demo/wedding/fireworks/scroll");
    const eid = await text("/demo/eid_fitr/fireworks/fold");
    for (const part of ['data-frame="malam-gerbang"', 'class="bianglala"', 'class="valance"', "page-stage"]) expect(wedding).toContain(part);
    const fuse = 'class="sumbu-malam"';
    const boat = 'class="perahu-malam"';
    expect(newYear).toContain(fuse);
    expect(wedding).toContain(boat);
    expect(eid).toContain('class="lampion-lepas"');
    for (const other of [wedding, eid]) expect(other).not.toContain(fuse);
    for (const other of [newYear, eid]) expect(other).not.toContain(boat);
  });

  test("every demo has a song to press play on, recorded with its source and license", async () => {
    const credits = readFileSync("docs/DEMO-PHOTOS.md", "utf8");
    for (const { file } of Object.values(DEMO_MUSIC)) {
      expect(credits).toMatch(new RegExp(`\\| ${file}\\.mp3 \\|.*https://.*\\| Domain publik \\|`));
      expect(readFileSync(`public/assets/music/${file}.mp3`).byteLength).toBeLessThan(1_000_000);
    }
    for (const [path, file] of [["wedding/jawa/scroll", "dreaming"], ["wedding/jawa/book", "dreaming"], ["birthday/party/story", "allegretto"]]) {
      const html = await (await h.request(`/demo/${path}`)).text();
      expect(html).toMatch(new RegExp(`<audio src="/assets/music/${file}\\.mp3[^>]*preload="none"`));
      expect(html).not.toContain("autoplay");
    }
  });

  test("every demo photo is recorded with its source and license", () => {
    const credits = readFileSync("docs/DEMO-PHOTOS.md", "utf8");
    for (const name of DEMO_PHOTOS) expect(credits).toMatch(new RegExp(`\\| ${name}\\.jpg \\|.*https://.*\\| CC0 \\|`));
  });

  test("every theme has a demo, and unknown or unoffered combinations do not", async () => {
    for (const theme of PAGE_THEME_NAMES) expect((await h.request(`/demo/wedding/${theme}/scroll`)).status).toBe(200);
    for (const path of ["/demo/nope/jawa/scroll", "/demo/wedding/nope/scroll", "/demo/wedding/jawa/nope", "/demo/wedding/jawa/ticket"]) expect((await h.request(path)).status).toBe(404);
  });

  test("a demo may be framed by our own pages only and is not indexed", async () => {
    const res = await h.request("/demo/wedding/jawa/scroll");
    expect(res.headers.get("content-security-policy")).toContain("frame-ancestors 'self'");
    expect(await res.text()).toContain("noindex");
    expect((await h.request("/catalog")).headers.get("content-security-policy")).toContain("frame-ancestors 'none'");
  });

  test("answers are not kept, and the visitor is told so", async () => {
    for (const form of ["rsvp", "wishes"]) {
      const res = await h.request(`/demo/wedding/jawa/scroll/${form}`, { form: { name: "Rina", attendance: "yes", pax: "1", message: "Halo" } });
      expect(res.status).toBe(303);
      const back = await text(res.headers.get("location") ?? "");
      expect(back).toContain(publicMessages("id").demo_reply);
    }
    for (const table of ["rsvps", "wishes"]) expect(await h.db.prepare(`SELECT count(*) AS n FROM ${table}`).first<{ n: number }>()).toEqual({ n: 0 });
  });
});

describe("T-034 catalog", () => {
  test("lists the active templates of an occasion with their starting price, invitations apart from cards", async () => {
    const wedding = await text("/catalog/wedding?lang=id");
    expect(wedding).toContain('href="/id/catalog/wedding/invitation-wayang"');
    expect(wedding).not.toContain("/card-");
    expect(wedding.replace(/\s/g, "")).toMatch(/MulaiRp25\.000.*MulaiRp35\.000/s);
    expect(await text("/catalog/eid_fitr?lang=id")).not.toContain("/invitation-");
    expect((await h.request("/catalog/nope")).status).toBe(404);
  });

  test("a template switched off by an admin leaves the catalog", async () => {
    await h.db.prepare("UPDATE templates SET is_active = 0 WHERE code = 'invitation-hanok'").run();
    expect((await h.request("/catalog/wedding/invitation-hanok")).status).toBe(404);
    expect(await text("/catalog/wedding")).not.toContain("invitation-hanok");
    await h.db.prepare("UPDATE templates SET is_active = 1 WHERE code = 'invitation-hanok'").run();
  });

  test("a template page shows the demo in the chosen format and starts a page with the same choice", async () => {
    const html = await text("/catalog/wedding/invitation-wayang?format=book&lang=id");
    expect(html).toContain('src="/demo/wedding/jawa/book"');
    expect(html).toMatch(/href="\/app\/pages\/new\?occasion=wedding&amp;template=\d+&amp;format=book"/);
    // A format of another occasion falls back to the first one.
    expect(await text("/catalog/wedding/invitation-wayang?format=ticket")).toContain('src="/demo/wedding/jawa/scroll"');
  });

  test("a template page shows the demo in desktop width, or in a phone's when asked, and keeps the choice", async () => {
    expect(demoPage("wedding", "scroll", "id", NOW).content.events.map(({ title }) => title)).toEqual(["Akad nikah", "Resepsi"]);
    const m = siteMessages("id");
    const wide = await text("/catalog/wedding/invitation-wayang?format=book&lang=id");
    expect(wide).toMatch(/aria-current="true"[^>]*>\s*Desktop/);
    // Two lazy frames: the one a window does not display never loads.
    expect(wide.match(/<iframe[^>]*loading="lazy"/g)).toHaveLength(2);
    const phone = await text("/catalog/wedding/invitation-wayang?format=book&view=phone&lang=id");
    expect(phone).toMatch(new RegExp(`aria-current="true"[^>]*>\\s*${m.screens.phone}`));
    expect(phone.match(/<iframe/g)).toHaveLength(1);
    expect(phone).toContain("?format=scroll&amp;view=phone");
  });

  test("the landing page leads to the catalog from every occasion", async () => {
    const html = await text("/?lang=id");
    for (const occasion of occasions) expect(html).toContain(`href="/id/catalog/${occasion}"`);
    expect(html).toContain(siteMessages("id").seeAll);
  });
});

test("a page says whether it ever went out, which decides between the steps and the manage screen", async () => {
  const cookie = await h.signUp("langkah@example.com");
  const editor = await h.createPage(cookie, "eid_fitr", "langkah-kartu");
  const read = async () => (await (await h.request(editor, { cookie })).json()) as { page: { status: string; publishedAt: string | null; lockVersion: number }; blockers: string[] };
  const draft = await read();
  expect(draft.page.publishedAt).toBeNull();
  expect(draft.blockers).toContain("needs_sender");
  await h.request(`${editor}/details`, { method: "PUT", cookie, json: { lockVersion: draft.page.lockVersion, title: "Lebaran", senderName: "Rina", message: "Halo", openingText: "", closingText: "", locale: "id" } });
  expect((await h.request(`${editor}/publish`, { cookie, json: {} })).status).toBe(200);
  await h.request(`${editor}/unpublish`, { cookie, json: {} });
  const back = await read();
  expect(back.page.status).toBe("draft");
  expect(back.page.publishedAt).not.toBeNull();
});

test("T-064 every demo says it is a sample, a real page does not", async () => {
  const cookie = await h.signUp("bukan-contoh@example.com");
  const editor = await h.createPage(cookie, "wedding", "bukan-contoh");
  expect(await (await h.request(previewOf(editor), { cookie })).text()).not.toContain("sample-label");
  for (const [occasion, format] of [["wedding", "scroll"], ["birthday", "story"], ["eid_fitr", "fold"]] as const) {
    const html = await (await h.request(`/demo/${occasion}/roses/${format}?lang=en`)).text();
    expect(html).toContain("Sample template by Wrenletters");
    expect(html).toContain(`href="/catalog/${occasion}"`);
  }
});

describe("T-129 designs of the editor in the catalog", () => {
  test("every occasion shows its own, named in the visitor's language, and each opens as a page", async () => {
    for (const occasion of Object.keys(OCCASIONS).filter(isOccasion)) {
      const own = ownSamples(occasion);
      expect(own.length).toBeGreaterThan(1);
      const catalog = await (await h.request(`/ar/catalog/${occasion}`)).text();
      const css = await h.request(`/demo/designs/${occasion}.ar.css`);
      expect(css.headers.get("content-type")).toContain("text/css");
      const rules = await css.text();
      const { samples } = await loadDesignTexts("ar");
      for (const sample of own) {
        expect(catalog).toContain(`/ar/catalog/${occasion}/design-${sample}"`);
        expect(catalog).toContain(samples[sample]);
        expect(rules).toContain(`#dz-${sample}0-0{`);
      }
      expect(catalog).not.toContain("style=");
    }
  });

  test("a design has a page and a demo in every language, and nothing it says is left in another one", async () => {
    for (const locale of LOCALE_CODES) {
      const [page, demo] = await Promise.all(["/catalog/aqiqah/design-lamb", "/demo/design/aqiqah/lamb"].map(async (path) => (await h.request(`${path.startsWith("/demo") || locale === "en" ? "" : `/${locale}`}${path}`, { cookie: `site_lang=${locale}` })).text()));
      const { samples, buttonWords } = await loadDesignTexts(locale);
      expect(page).toContain(samples.lamb);
      expect(demo).toContain(`<html lang="${locale}"`);
      expect(demo).toContain(buttonWords.open);
      expect(demo).toContain('id="inside"');
    }
    expect((await h.request("/catalog/wedding/design-lamb")).status).toBe(404);
    expect((await h.request("/demo/design/wedding/ketupat")).status).toBe(404);
    expect((await h.request("/demo/designs/wedding.xx.css")).status).toBe(404);
    const sitemap = await (await h.request("/sitemap.xml")).text();
    expect(sitemap).toContain("/ar/catalog/eid_fitr/design-ketupat<");
    expect(sitemap).not.toContain("design-elegant<");
  });
});
