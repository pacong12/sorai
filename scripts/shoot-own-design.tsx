// The three cards beside "design your own" on the landing page, in every language (T-103). Run by hand when a sample changes: needs Chrome; the pictures are committed.
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type DesignFont, fontSheet } from "../src/domain/design/fonts";
import type { TextElement } from "../src/domain/design/model";
import { type Sample, sampleDesign } from "../src/domain/design/samples";
import { cardOf } from "../src/domain/design/sheets";
import { designCss } from "../src/domain/design/style";
import type { Occasion } from "../src/domain/occasions";
import { loadDesignTexts } from "../src/i18n/design-texts";
import { LOCALE_CODES } from "../src/i18n/locales";
import { siteMessages } from "../src/i18n/site-messages";
import { starterText } from "../src/i18n/starter-texts";
import { demoTitle } from "../src/modules/demo/demo-page";
import { Drawing } from "../src/views/public/formats/canvas";

const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PUBLIC = join(import.meta.dir, "../public");
const OUT = join(PUBLIC, "assets/own-design");
const SIZE = { width: 540, height: 960 };
const AT_ONCE = 4;
const MAX_TIME = 12_000;
const MAX_FAILED = 12;
const CARDS: readonly { sample: Sample; occasion: Occasion; title: Partial<TextElement> }[] = [
  { sample: "party", occasion: "birthday_card", title: { curve: 90 } },
  { sample: "lunar", occasion: "lunar_new_year", title: {} },
  { sample: "eid", occasion: "eid_fitr", title: {} },
];

const pages = new Map<string, string>();
for (const locale of LOCALE_CODES) {
  const { dear, dearYou } = await loadDesignTexts(locale);
  const [guest = "", sender = ""] = siteMessages(locale).sampleGuests;
  for (const { sample, occasion, title } of CARDS) {
    const words = demoTitle(occasion, locale);
    const plain = sampleDesign(sample, { title: words, message: starterText(locale, occasion).message, dear, you: dearYou, locale });
    const design = { ...plain, elements: plain.elements.map((element) => (element.type === "text" && element.text === words ? { ...element, ...title } : element)) };
    const card = cardOf(design);
    const names = { guest, sender };
    const fonts = new Set<DesignFont>(design.elements.flatMap((element) => (element.type === "text" ? [element.font] : [])));
    const sheets = ["/assets/design.css", ...[...fonts].map(fontSheet)].map((href) => `<link rel="stylesheet" href="${href}">`).join("");
    const drawing = card.sheets.map((sheet) => String(<Drawing sheet={sheet} names={names} />)).join("").replace(" data-playing", " data-still");
    pages.set(`/${sample}-${locale}`, `<!doctype html><meta charset="utf-8">${sheets}<style>*{box-sizing:border-box}body{margin:0}${designCss(card, names)}</style>${drawing}`);
  }
}

mkdirSync(OUT, { recursive: true });
const server = Bun.serve({
  port: 0,
  fetch: ({ url }) => {
    const { pathname } = new URL(url);
    const page = pages.get(pathname);
    return page ? new Response(page, { headers: { "content-type": "text/html" } }) : new Response(Bun.file(join(PUBLIC, pathname)));
  },
});
const temp = mkdtempSync(join(tmpdir(), "own-design-"));
const queue = [...pages.keys()];
let failed = 0;
await Promise.all(
  Array.from({ length: AT_ONCE }, async (_, worker) => {
    for (let path = queue.shift(); path; path = queue.shift()) {
      const shot = Bun.spawn([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars", `--user-data-dir=${join(temp, String(worker))}`, `--window-size=${SIZE.width},${SIZE.height}`, "--virtual-time-budget=4000", `--screenshot=${join(OUT, `${path.slice(1)}.webp`)}`, `${server.url.origin}${path}`], { stdout: "ignore", stderr: "ignore", timeout: MAX_TIME });
      // Chrome sometimes hangs at the start; that card gets another turn.
      if ((await shot.exited) !== 0) {
        if (++failed > MAX_FAILED) throw new Error(`Chrome keeps failing at ${path}`);
        queue.push(path);
      }
    }
  }),
);
rmSync(temp, { recursive: true });
await server.stop();
