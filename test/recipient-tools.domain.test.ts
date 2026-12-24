import { describe, expect, test } from "bun:test";
import { countdownParts } from "../src/domain/countdown";
import { csvCell, toCsv } from "../src/domain/csv";
import { eventInstant } from "../src/domain/datetime";
import { buildIcs } from "../src/domain/ics";

describe("F-25 event instants and countdown", () => {
  test("wall-clock time converts with the fixed Indonesian offsets", () => {
    expect(eventInstant("2027-02-13T19:00", "Asia/Jakarta")?.toISOString()).toBe("2027-02-13T12:00:00.000Z");
    expect(eventInstant("2027-02-13T19:00", "Asia/Makassar")?.toISOString()).toBe("2027-02-13T11:00:00.000Z");
    expect(eventInstant("2027-02-13T07:00", "Asia/Jayapura")?.toISOString()).toBe("2027-02-12T22:00:00.000Z");
    expect(eventInstant("2027-02-30T19:00", "Asia/Jakarta")).toBeNull();
    expect(eventInstant("2027-02-13T19:00", "Europe/Paris")).toBeNull();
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
    uid: "event-1@sorai.id",
    start: new Date("2027-02-13T12:00:00Z"),
    end: new Date("2027-02-13T14:00:00Z"),
    summary: "Resepsi; Budi, Ani",
    location: "Gedung Serbaguna\nJl. Mawar 1",
    description: "https://sorai.id/u/budi-ani",
    url: "https://sorai.id/u/budi-ani",
  };

  test("writes UTC times and escapes RFC 5545 text", () => {
    const ics = buildIcs(event, new Date("2027-01-10T03:00:00Z"), "Sorai");
    expect(ics).toContain("DTSTART:20270213T120000Z\r\n");
    expect(ics).toContain("DTEND:20270213T140000Z\r\n");
    expect(ics).toContain("DTSTAMP:20270110T030000Z\r\n");
    expect(ics).toContain("SUMMARY:Resepsi\; Budi\\, Ani\r\n");
    expect(ics).toContain("LOCATION:Gedung Serbaguna\\nJl. Mawar 1\r\n");
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
  });

  test("folds long lines at 75 octets without splitting characters", () => {
    const ics = buildIcs({ ...event, summary: "Syukuran é ".repeat(20) }, new Date(0), "Sorai");
    const encoder = new TextEncoder();
    for (const line of ics.split("\r\n")) expect(encoder.encode(line).length).toBeLessThanOrEqual(75);
    expect(ics.replace(/\r\n /g, "")).toContain(`SUMMARY:${"Syukuran é ".repeat(20)}`);
  });
});
