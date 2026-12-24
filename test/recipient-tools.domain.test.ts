import { describe, expect, test } from "bun:test";
import { csvCell, toCsv } from "../src/domain/csv";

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
