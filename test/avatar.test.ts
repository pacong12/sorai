import { expect, test } from "bun:test";
import { loadDrawing } from "../web/src/lib/avatar-drawing";

test("T-074: an account keeps its own picture, drawn without asking another site", async () => {
  const draw = await loadDrawing();
  const picture = draw("user-1");
  expect(picture).toStartWith("data:image/svg+xml");
  expect(draw("user-1")).toBe(picture);
  expect(draw("user-2")).not.toBe(picture);
  const svg = decodeURIComponent(picture.slice(picture.indexOf(",") + 1));
  expect(svg).not.toMatch(/(?:href|src)="https?:/);
  expect(svg).not.toContain("user-1");
});
