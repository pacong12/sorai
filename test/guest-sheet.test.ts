import { describe, expect, test } from "bun:test";
import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import { toCsv } from "../src/domain/csv";
import { guestTemplate, readGuestSheet } from "../src/domain/guest-sheet";
import { parseRecipientLines } from "../src/domain/recipient-import";
import { loadDashboardMessages } from "../src/i18n/dashboard-messages";
import { LOCALE_CODES } from "../src/i18n/locales";

const HEADERS = ["Name", "WhatsApp number"] as const;
const SHEET = "xl/worksheets/sheet1.xml";
const csv = (text: string) => readGuestSheet(strToU8(text), HEADERS);

/** The template with rows typed under its header, as a spreadsheet program saves it. */
function filled(rows: string, extra: Record<string, string> = {}): Uint8Array {
  const files = unzipSync(guestTemplate(HEADERS));
  const sheet = strFromU8(files[SHEET] ?? new Uint8Array()).replace("</sheetData>", `${rows}</sheetData>`);
  return zipSync({ ...files, [SHEET]: strToU8(sheet), ...Object.fromEntries(Object.entries(extra).map(([path, xml]) => [path, strToU8(xml)])) });
}

describe("T-071 guest list files", () => {
  test("the template carries both column names in every language and has no guests yet", async () => {
    for (const locale of LOCALE_CODES) {
      const [{ name, whatsappNumber }] = await loadDashboardMessages(locale);
      const template = guestTemplate([name, whatsappNumber]);
      expect(strFromU8(unzipSync(template)[SHEET] ?? new Uint8Array())).toContain(name);
      expect(readGuestSheet(template, [name, whatsappNumber])).toEqual([]);
    }
  });

  test("a filled template gives its guests: shared, styled, inline and numeric cells", () => {
    const rows = `<row r="2"><c r="A2" t="s"><v>0</v></c><c r="B2" s="1" t="s"><v>1</v></c></row><row r="3"/><row r="4"><c r="A4" t="inlineStr"><is><t>Tom &amp; Jane</t></is></c><c r="B4"><v>81234567890</v></c></row><row r="5"><c r="A5" t="s"><v>2</v></c><c r="B5"><v>6.281234567891E12</v></c></row><row r="6"><c r="A6" t="inlineStr"><is><t>No number</t></is></c></row>`;
    const shared = '<sst><si><t>Ahmad, S.Kom</t></si><si><t>+62 812-3456-7892</t></si><si><r><t xml:space="preserve">Ibu </t></r><r><rPr><b/></rPr><t>Sari</t></r></si></sst>';
    const lines = readGuestSheet(filled(rows, { "xl/sharedStrings.xml": shared }), HEADERS);
    expect(lines).toEqual(["Ahmad, S.Kom\t+62 812-3456-7892", "Tom & Jane\t81234567890", "Ibu Sari\t6281234567891", "No number\t"]);
    expect(parseRecipientLines(lines.join("\n"), "ID")).toEqual({
      accepted: [
        { name: "Ahmad, S.Kom", phone: "6281234567892" },
        { name: "Tom & Jane", phone: "6281234567890" },
        { name: "Ibu Sari", phone: "6281234567891" },
        { name: "No number", phone: null },
      ],
      rejected: [],
    });
  });

  test("CSV files: comma, semicolon, quotes, byte order mark and old Windows encoding", () => {
    expect(csv('Name,WhatsApp number\r\n"Ahmad, S.Kom",0812 3456 7890\r\n"The ""Wilsons""",')).toEqual(["Ahmad, S.Kom\t0812 3456 7890", 'The "Wilsons"\t']);
    expect(csv("\uFEFFName;Phone\nRina;+6281234567890\n")).toEqual(["Rina\t+6281234567890"]);
    expect(readGuestSheet(Uint8Array.from([0x4a, 0x6f, 0x73, 0xe9, 0x2c, ...strToU8("+34612345678")]), HEADERS)).toEqual(["José\t+34612345678"]);
  });

  test("a list of the owner's own: numbered rows, columns in another order, no header", () => {
    expect(csv("No,HP,Nama Tamu,Alamat\n1,081234567890,Pak Joko,Bandung\n2,,Bu Siti,")).toEqual(["Pak Joko\t081234567890", "Bu Siti\t"]);
    expect(csv("Pak Joko\nBu Siti")).toEqual(["Pak Joko\t", "Bu Siti\t"]);
    expect(csv("Name\nPak Joko")).toEqual(["Pak Joko\t"]);
  });

  test("the list we export can be read back", () => {
    const exported = toCsv([["Nama", "Nomor WhatsApp", "Link personal"], ["Pak Joko", "6281234567890", "https://x.test/u/a/pak-joko-abcd"]]);
    expect(readGuestSheet(strToU8(exported), HEADERS)).toEqual(["Pak Joko\t6281234567890"]);
  });

  test("other files are refused", () => {
    expect(() => readGuestSheet(Uint8Array.from([0xd0, 0xcf, 0x11, 0xe0, 0, 0]), HEADERS)).toThrow();
    expect(() => readGuestSheet(zipSync({ "word/document.xml": strToU8("<w/>") }), HEADERS)).toThrow();
    expect(readGuestSheet(new Uint8Array(), HEADERS)).toEqual([]);
  });
});
