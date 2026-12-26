import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { parseYoutubeId } from "../src/domain/youtube";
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

const ID = "aqz-KE-bpKQ";
const videoOf = async (slug: string) => (await h.db.prepare("SELECT youtube_id AS id FROM pages WHERE slug = ?").bind(slug).first<{ id: string | null }>())?.id;

describe("T-075 a YouTube video on a page", () => {
  test("every usual YouTube address leads to the same video, and nothing else is taken", () => {
    for (const link of [
      `https://www.youtube.com/watch?v=${ID}`,
      `https://youtube.com/watch?list=PL1&v=${ID}&t=30s`,
      `https://youtu.be/${ID}?si=abc`,
      ` youtu.be/${ID} `,
      `https://m.youtube.com/shorts/${ID}`,
      `https://www.youtube.com/live/${ID}?feature=share`,
      `https://www.youtube.com/embed/${ID}`,
    ])
      expect([link, parseYoutubeId(link)]).toEqual([link, ID]);
    for (const link of ["", "hello", ID, "https://vimeo.com/1234", `https://youtube.com.example.com/watch?v=${ID}`, `https://example.com/?u=youtu.be/${ID}`, "https://youtu.be/short", `https://youtu.be/${ID}"onload=x`, "https://www.youtube.com/@channel", `javascript:alert("youtu.be/${ID}")`]) expect([link, parseYoutubeId(link)]).toEqual([link, null]);
  });

  test("the page shows a play button and asks YouTube for nothing by itself", async () => {
    const cookie = await h.signUp("video@example.com");
    const editor = await h.createPage(cookie, "wedding", "video-nikah");
    const save = (link: string) => outcome(h.request(`${editor}/video`, { method: "PUT", cookie, json: { link } }));
    const preview = async () => (await h.request(previewOf(editor), { cookie })).text();
    expect(await preview()).not.toContain("data-video");

    expect(await save(`https://youtu.be/${ID}?si=abc`)).toBe("ok");
    const response = await h.request(previewOf(editor), { cookie });
    const html = await response.text();
    expect(html).toContain(`data-video="${ID}"`);
    expect(html).not.toMatch(/<iframe[^>]*youtube|ytimg|si=abc/);
    expect(response.headers.get("content-security-policy")).toContain("frame-src 'self' https://www.youtube-nocookie.com");

    expect(await save("https://vimeo.com/1234")).toBe("video_link_invalid");
    expect(await videoOf("video-nikah")).toBe(ID);

    await h.request(`${editor}/duplicate`, { cookie, json: { slug: "video-nikah-2" } });
    expect(await videoOf("video-nikah-2")).toBe(ID);

    expect(await outcome(h.request(`${editor}/parts`, { method: "PUT", cookie, json: { hidden: ["video"], allowWishes: false } }))).toBe("ok");
    expect(await preview()).not.toContain("data-video");
    expect(await save("")).toBe("ok");
    expect(await videoOf("video-nikah")).toBeNull();
  });

  test("someone else cannot change the video", async () => {
    const owner = await h.signUp("video-owner@example.com");
    const editor = await h.createPage(owner, "birthday", "video-owner");
    const other = await h.signUp("video-other@example.com");
    expect((await h.request(`${editor}/video`, { method: "PUT", cookie: other, json: { link: `https://youtu.be/${ID}` } })).status).toBe(404);
    expect(await videoOf("video-owner")).toBeNull();
  });
});
