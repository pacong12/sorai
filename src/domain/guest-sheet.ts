import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";

/**
 * Reads the guest list out of an Excel or CSV file, and writes the empty one to fill in.
 * Runs in the browser: the file itself is never uploaded, only the lines the owner confirms.
 */

export const MAX_SHEET_BYTES = 2 * 1024 * 1024;
/** A small file can unpack to a huge one. */
const MAX_UNPACKED_BYTES = 30 * 1024 * 1024;
const PHONE_COLUMN_TEXT_STYLE = 1;

type Row = string[];

// Excel files.

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const xmlText = (value: string) =>
  value.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (whole, hex?: string, decimal?: string, name?: string) => {
    if (name) return ENTITIES[name] ?? whole;
    const code = hex ? Number.parseInt(hex, 16) : Number(decimal);
    return code <= 0x10ffff ? String.fromCodePoint(code) : "";
  });
const xmlEscape = (value: string) => value.replace(/[<>&"]/g, (char) => `&#${char.charCodeAt(0)};`);
const attribute = (tag: string, name: string) => xmlText(new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1] ?? "");
/** Some programs write `<x:row>` for `<row>`. */
const elements = (xml: string, name: string) => [...xml.matchAll(new RegExp(`<(?:\\w+:)?${name}(\\s[^>]*?)?(?:/>|>([\\s\\S]*?)</(?:\\w+:)?${name}>)`, "g"))].map(([, tag = "", inner = ""]) => ({ tag, inner }));
/** A text can be split over differently styled runs; the reading aid above Japanese text is not part of it. */
const textOf = (xml: string) => elements(xml.replace(/<(?:\w+:)?rPh[\s>][\s\S]*?<\/(?:\w+:)?rPh>/g, ""), "t").map(({ inner }) => xmlText(inner)).join("");

function columnIndex(reference: string): number {
  let index = 0;
  for (const letter of /^[A-Z]+/.exec(reference)?.[0] ?? "") index = index * 26 + letter.charCodeAt(0) - 64;
  return index - 1;
}

/** Excel keeps a long number as 6.2812E+12. */
const numberText = (value: string) => (/e/i.test(value) && Number.isSafeInteger(Number(value)) ? String(Number(value)) : value);

function cellText(tag: string, inner: string, shared: readonly string[]): string {
  const type = attribute(tag, "t");
  if (type === "inlineStr") return textOf(inner);
  const value = xmlText(elements(inner, "v")[0]?.inner ?? "");
  if (type === "s") return shared[Number(value)] ?? "";
  return type === "" || type === "n" ? numberText(value) : value;
}

function readXlsx(bytes: Uint8Array): Row[] {
  let unpacked = 0;
  const files = unzipSync(bytes, {
    filter: ({ name, originalSize }) => {
      if (!/^xl\/(workbook\.xml|_rels\/workbook\.xml\.rels|sharedStrings\.xml|worksheets\/[^/]+\.xml)$/.test(name)) return false;
      unpacked += originalSize;
      if (unpacked > MAX_UNPACKED_BYTES) throw new Error("the file is too large");
      return true;
    },
  });
  const read = (path: string) => (files[path] ? strFromU8(files[path]) : "");
  const firstSheet = attribute(elements(read("xl/workbook.xml"), "sheet")[0]?.tag ?? "", "r:id");
  const target = elements(read("xl/_rels/workbook.xml.rels"), "Relationship").find(({ tag }) => attribute(tag, "Id") === firstSheet);
  const path = target ? attribute(target.tag, "Target").replace(/^\/?(xl\/)?/, "xl/") : "xl/worksheets/sheet1.xml";
  if (!files[path]) throw new Error("the file has no sheet");
  const shared = elements(read("xl/sharedStrings.xml"), "si").map(({ inner }) => textOf(inner));
  return elements(read(path), "row").map(({ inner }) => {
    const row: Row = [];
    for (const { tag, inner: cell } of elements(inner, "c")) {
      const reference = attribute(tag, "r");
      const index = reference ? columnIndex(reference) : row.length;
      // Excel has 16,384 columns; a list of guests has a handful.
      if (index >= 0 && index < 100) row[index] = cellText(tag, cell, shared);
    }
    return Array.from(row, (value) => value ?? "");
  });
}

// CSV files.

function decodeText(bytes: Uint8Array): string {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder("utf-16le").decode(bytes);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes); // Excel on Windows, "CSV" without UTF-8.
  }
}

function readCsv(text: string): Row[] {
  // Excel writes ";" where the comma is the decimal mark.
  const firstLine = (/^[^\r\n]*/.exec(text)?.[0] ?? "").replace(/"[^"]*"/g, "");
  const delimiter = ["\t", ";", ","].find((mark) => firstLine.includes(mark)) ?? ",";
  const rows: Row[] = [];
  let row: Row = [];
  let cell = "";
  let quoted = false;
  const endCell = () => {
    row.push(cell);
    cell = "";
  };
  for (let i = 0; i < text.length; i++) {
    const char = text.charAt(i);
    if (quoted) {
      if (char !== '"') cell += char;
      else if (text.charAt(i + 1) === '"') cell += text.charAt(++i);
      else quoted = false;
    } else if (char === '"' && cell === "") quoted = true;
    else if (char === delimiter) endCell();
    else if (char === "\n") {
      endCell();
      rows.push(row);
      row = [];
    } else if (char !== "\r") cell += char;
  }
  endCell();
  rows.push(row);
  return rows;
}

// From rows to guests.

const isPhone = (value: string) => /^[\s\d()+./-]+$/.test(value) && value.replace(/\D/g, "").length >= 7;
const hasLetters = (value: string) => /\p{L}/u.test(value);

/** The column with the most matches; the first of equals. -1 when nothing matches. */
function bestColumn(rows: readonly Row[], matches: (value: string) => boolean, skip = -1): number {
  const counts: number[] = [];
  for (const row of rows) row.forEach((value, index) => index !== skip && matches(value) && (counts[index] = (counts[index] ?? 0) + 1));
  return counts.reduce((best, count, index) => (count > (counts[best] ?? 0) ? index : best), -1);
}

/** Guests as "name<tab>number" lines. Finds both columns itself, so a list the owner already had works too. */
function guestLines(rows: readonly Row[], headers: readonly string[]): string[] {
  // An apostrophe in front keeps a spreadsheet from running the cell; our own CSV writes it too.
  const cells = rows.map((row) => row.map((value) => value.replace(/\s+/g, " ").trim().replace(/^'(?=[=+@-])/, ""))).filter((row) => row.some(Boolean));
  const phoneColumn = bestColumn(cells, isPhone);
  const [first, ...rest] = cells;
  if (!first) return [];
  const isHeader = first.some((value) => headers.includes(value)) || (phoneColumn >= 0 && hasLetters(first[phoneColumn] ?? ""));
  const body = isHeader ? rest : cells;
  const known = isHeader ? first.findIndex((value) => value === headers[0]) : -1;
  const nameColumn = known >= 0 ? known : bestColumn(body, hasLetters, phoneColumn);
  return body.map((row) => `${row[nameColumn] ?? ""}\t${row[phoneColumn] ?? ""}`).filter((line) => line.trim());
}

/** Throws when the file is neither Excel (.xlsx) nor text. `headers` are the column names of the template, name first. */
export function readGuestSheet(bytes: Uint8Array, headers: readonly string[]): string[] {
  const isZip = bytes[0] === 0x50 && bytes[1] === 0x4b;
  if (isZip) return guestLines(readXlsx(bytes), headers);
  const text = decodeText(bytes);
  if (text.includes("\0")) throw new Error("not a text file"); // Such as the old .xls.
  return guestLines(readCsv(text.replace(/^\uFEFF/, "")), headers);
}

const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const MAIN = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const RELS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const PACKAGE = "http://schemas.openxmlformats.org/package/2006";

/** An empty Excel sheet with the two columns. The number column is text, so Excel keeps a leading 0 or +. */
export function guestTemplate([name, phone]: readonly [name: string, phone: string]): Uint8Array<ArrayBuffer> {
  const header = (cell: string, text: string) => `<c r="${cell}" s="2" t="inlineStr"><is><t>${xmlEscape(text)}</t></is></c>`;
  const files = {
    "[Content_Types].xml": `${XML}<Types xmlns="${PACKAGE}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`,
    "_rels/.rels": `${XML}<Relationships xmlns="${PACKAGE}/relationships"><Relationship Id="rId1" Type="${RELS}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    "xl/workbook.xml": `${XML}<workbook xmlns="${MAIN}" xmlns:r="${RELS}"><sheets><sheet name="Wrenletters" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    "xl/_rels/workbook.xml.rels": `${XML}<Relationships xmlns="${PACKAGE}/relationships"><Relationship Id="rId1" Type="${RELS}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${RELS}/styles" Target="styles.xml"/></Relationships>`,
    "xl/styles.xml": `${XML}<styleSheet xmlns="${MAIN}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="49" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="49" fontId="1" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/></cellXfs></styleSheet>`,
    "xl/worksheets/sheet1.xml": `${XML}<worksheet xmlns="${MAIN}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="1" width="34" customWidth="1"/><col min="2" max="2" width="26" style="${PHONE_COLUMN_TEXT_STYLE}" customWidth="1"/></cols><sheetData><row r="1">${header("A1", name)}${header("B1", phone)}</row></sheetData></worksheet>`,
  };
  return zipSync(Object.fromEntries(Object.entries(files).map(([path, xml]) => [path, strToU8(xml)])));
}
