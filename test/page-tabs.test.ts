import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PAGE_TABS, tabOf } from "../web/src/screens/page/page-tabs";

test("addresses from before the four tabs still open the right tab", () => {
  expect(["", "edit", "look", "recipients", "responses", "checkin", "bill"].map((path) => tabOf(path, false).tab)).toEqual(["overview", "edit", "edit", "guests", "guests", "guests", "bill"]);
  expect(tabOf("look", false).screen).toBe("look");
  expect(tabOf("unknown", false).tab).toBe("overview");
});

test("a greeting card has no check-in or photo album, an invitation has", () => {
  expect(tabOf("recipients", true).screens.map(([screen]) => screen)).toEqual(["recipients", "responses"]);
  expect(tabOf("recipients", false).screens.map(([screen]) => screen)).toEqual(["recipients", "responses", "checkin", "album"]);
});

test("every screen of the tabs has a route", () => {
  const routes = readFileSync(join(import.meta.dir, "..", "web", "src", "app.tsx"), "utf8");
  for (const [, screens] of PAGE_TABS) for (const [, path] of screens) if (path) expect(routes).toContain(`{ path: "${path}", lazy`);
});
