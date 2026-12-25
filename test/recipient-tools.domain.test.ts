import { describe, expect, test } from "bun:test";
import { countdownParts } from "../src/domain/countdown";
import { csvCell, toCsv } from "../src/domain/csv";
import { eventInstant } from "../src/domain/datetime";
import { buildIcs } from "../src/domain/ics";
import { planImport, parseRecipientLines } from "../src/domain/recipient-import";

describe("F-25 event instants and countdown", () => {
  test("wall-clock time converts with the fixed Indonesian offsets", () => {
    expect(eventInstant("2027-02-13T19:00", "Asia/Jakarta")?.toISOString()).toBe("2027-02-13T12:00:00.000Z");
    expect(eventInstant("2027-02-13T19:00", "Asia/Makassar")?.toISOString()).toBe("2027-02-13T11:00:00.000Z");
    expect(eventInstant("2027-02-13T07:00", "Asia/Jayapura")?.toISOString()).toBe("2027-02-12T22:00:00.000Z");
    expect(eventInstant("2027-02-30T19:00", "Asia/Jakarta")).toBeNull();
    expect(eventInstant("2027-02-13T19:00", "Asia/Nowhere")).toBeNull();
  });

  test.each([
    ["winter", "2027-01-15T12:00", "America/New_York", "2027-01-15T17:00:00.000Z"],
    ["summer", "2027-07-15T12:00", "America/New_York", "2027-07-15T16:00:00.000Z"],
    ["just before clocks go forward", "2027-03-14T01:59", "America/New_York", "2027-03-14T06:59:00.000Z"],
    ["just after clocks go forward", "2027-03-14T03:00", "America/New_York", "2027-03-14T07:00:00.000Z"],
    ["skipped time", "2027-03-14T02:30", "America/New_York", "2027-03-14T07:30:00.000Z"],
    ["repeated time, first occurrence", "2027-11-07T01:30", "America/New_York", "2027-11-07T05:30:00.000Z"],
    ["southern summer", "2027-01-15T12:00", "Australia/Sydney", "2027-01-15T01:00:00.000Z"],
    ["half-hour offset", "2027-07-15T12:00", "Asia/Kolkata", "2027-07-15T06:30:00.000Z"],
    ["midnight", "2027-07-15T00:00", "Europe/London", "2027-07-14T23:00:00.000Z"],
  ])("T-024 daylight saving: %s", (_, local, zone, expected) => {
    expect(eventInstant(local, zone)?.toISOString()).toBe(expected);
  });

  test("countdown splits the remaining time and ends at zero", () => {
    const now = Date.parse("2027-02-01T00:00:00Z");
    expect(countdownParts(Date.parse("2027-02-03T05:06:07Z"), now)).toEqual({ days: 2, hours: 5, minutes: 6, seconds: 7 });
    expect(countdownParts(now, now)).toBeNull();
    expect(countdownParts(now - 1000, now)).toBeNull();
  });
});

describe("F-28 CSV", () => {
  test("quotes separators and neutralises spreadsheet formulas", () => {
    expect(csvCell('Budi, "Ani"')).toBe('"Budi, ""Ani"""');
    expect(csvCell("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)");
    expect(csvCell("+62812")).toBe("'+62812");
    expect(csvCell("@cmd")).toBe("'@cmd");
    expect(csvCell(null)).toBe("");
    expect(csvCell(2)).toBe("2");
  });

  test("starts with a BOM and ends lines with CRLF", () => {
    expect(toCsv([["a", "b"], ["c", null]])).toBe("﻿a,b\r\nc,\r\n");
  });
});

describe("F-25 calendar file", () => {
  const event = {
    uid: "event-1@wrenletters.online",
    start: new Date("2027-02-13T12:00:00Z"),
    end: new Date("2027-02-13T14:00:00Z"),
    summary: "Resepsi; Budi, Ani",
    location: "Gedung Serbaguna\nJl. Mawar 1",
    description: "https://wrenletters.online/u/budi-ani",
    url: "https://wrenletters.online/u/budi-ani",
  };

  test("writes UTC times and escapes RFC 5545 text", () => {
    const ics = buildIcs(event, new Date("2027-01-10T03:00:00Z"), "Wrenletters");
    expect(ics).toContain("DTSTART:20270213T120000Z\r\n");
    expect(ics).toContain("DTEND:20270213T140000Z\r\n");
    expect(ics).toContain("DTSTAMP:20270110T030000Z\r\n");
    expect(ics).toContain("SUMMARY:Resepsi\; Budi\\, Ani\r\n");
    expect(ics).toContain("LOCATION:Gedung Serbaguna\\nJl. Mawar 1\r\n");
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
  });

  test("folds long lines at 75 octets without splitting characters", () => {
    const ics = buildIcs({ ...event, summary: "Syukuran é ".repeat(20) }, new Date(0), "Wrenletters");
    const encoder = new TextEncoder();
    for (const line of ics.split("\r\n")) expect(encoder.encode(line).length).toBeLessThanOrEqual(75);
    expect(ics.replace(/\r\n /g, "")).toContain(`SUMMARY:${"Syukuran é ".repeat(20)}`);
  });
});

describe("T-026 pasted recipient lists", () => {
  test.each([",", ";", "\t", "，", "；", "،", "؛"])("the separator %p splits name and number", (separator) => {
    const { accepted, rejected } = parseRecipientLines(`Rina${separator} +62 812 3456 7890`);
    expect(rejected).toEqual([]);
    expect(accepted).toEqual([{ name: "Rina", phone: "6281234567890" }]);
  });
});

describe("T-072 guests already on the list", () => {
  const budi = { name: "Budi", phone: "6281234567890" };
  const siti = { name: "Bu Siti", phone: null };
  const listed = (...guests: { name: string; phone: string | null }[]) => guests.map((guest, index) => ({ ...guest, id: index + 1 }));

  test("the same list again changes nothing, whatever the capitals and spaces", () => {
    expect(planImport([{ ...budi, name: "budi" }, { name: "BU  SITI", phone: null }], listed(budi, siti))).toEqual({ fresh: [], numbers: [], skipped: 2 });
    expect(planImport([budi, budi], [])).toEqual({ fresh: [budi], numbers: [], skipped: 1 });
  });

  test("another name on the same number, or another number, is another guest", () => {
    const others = [{ ...budi, name: "Ani" }, { ...budi, phone: "6281234567891" }];
    expect(planImport(others, listed(budi))).toEqual({ fresh: others, numbers: [], skipped: 0 });
  });

  test("a name without a number stands for the listed guest who has one", () => {
    expect(planImport([{ ...budi, phone: null }], listed(budi))).toEqual({ fresh: [], numbers: [], skipped: 1 });
  });

  test("two guests with one name and no number stay two", () => {
    expect(planImport([siti, siti], [])).toEqual({ fresh: [siti, siti], numbers: [], skipped: 0 });
    expect(planImport([siti, siti], listed(siti))).toEqual({ fresh: [siti], numbers: [], skipped: 1 });
    expect(planImport([siti, siti], listed(siti, siti))).toEqual({ fresh: [], numbers: [], skipped: 2 });
  });

  test("a number filled in later goes to the listed guest, unless several could be meant", () => {
    const withNumber = { ...siti, phone: "6281300001111" };
    expect(planImport([withNumber], listed(budi, siti))).toEqual({ fresh: [], numbers: [{ id: 2, phone: "6281300001111" }], skipped: 0 });
    expect(planImport([withNumber], listed(siti, siti))).toEqual({ fresh: [withNumber], numbers: [], skipped: 0 });
    const another = { ...siti, phone: "6281300002222" };
    expect(planImport([withNumber, another], listed(siti))).toEqual({ fresh: [withNumber, another], numbers: [], skipped: 0 });
  });
});
