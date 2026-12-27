import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { createDb } from "../src/db/client";
import { isHevc, isMp4, MAX_VIDEO_BYTES } from "../src/domain/video";
import { presign } from "../src/lib/s3-sign";
import { runDailyJobs } from "../src/modules/pages/archive.job";
import { UPLOADS_PER_DAY } from "../src/modules/videos/video.routes";
import { videoStoreFromEnv } from "../src/modules/videos/video-store";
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

const text = (value: string) => new TextEncoder().encode(value);
const mp4 = (size = 200) => {
  const bytes = new Uint8Array(size);
  bytes.set(text("ftypisom"), 4);
  return bytes;
};
const CLIP = { bytes: 200, seconds: 12.5, width: 1920, height: 1080 };
type Started = { key: string; url: string };
type PageJson = { video: { storageKey: string } | null; bill: { lines: { code: string; quantity: number; unitAmount: number }[] } };

const start = (editor: string, cookie: string, clip: object = CLIP) => h.request(`${editor}/video/upload`, { cookie, json: clip });
const finish = (editor: string, cookie: string, key: string) => outcome(h.request(`${editor}/video/file`, { method: "PUT", cookie, json: { key } }));
const pathOf = (key: string) => `/bucket/video/${key}`;
const pageOf = async (editor: string, cookie: string) => (await h.request(editor, { cookie })).json<PageJson>();

/** From picking the file to seeing it on the page. */
async function upload(editor: string, cookie: string, clip = CLIP): Promise<string> {
  const { key } = await (await start(editor, cookie, clip)).json<Started>();
  h.videoFiles.set(pathOf(key), mp4(clip.bytes));
  expect(await finish(editor, cookie, key)).toBe("ok");
  return key;
}

const videoCodes = (page: PageJson) => page.bill.lines.filter(({ code }) => code === "video");
const slugStatus = (slug: string, set: string) => h.db.prepare(`UPDATE pages SET ${set} WHERE slug = ?`).bind(slug).run();

describe("T-113 a video the owner uploads", () => {
  test("the signature is the one Amazon publishes for its own example", async () => {
    const url = await presign(
      { accessKeyId: "AKIAIOSFODNN7EXAMPLE", secretAccessKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY", region: "us-east-1" },
      { method: "GET", url: "https://examplebucket.s3.amazonaws.com/test.txt", expiresIn: 86_400, now: new Date("2013-05-24T00:00:00Z") },
    );
    expect(new URL(url).searchParams.get("X-Amz-Signature")).toBe("aeeed9bbccd4d02ee5c0109b86d86835f995330da4c265957d157751f604d404");
  });

  test("an MP4 is told from anything else, and HEVC from what every browser plays", () => {
    expect(isMp4(mp4())).toBe(true);
    expect(isMp4(text("<html>ftyp"))).toBe(false);
    expect(isMp4(new Uint8Array())).toBe(false);
    expect(isHevc(text("....hhvc1...."))).toBe(true);
    expect(isHevc(text("....avc1.hvc"))).toBe(false);
  });

  test("the browser gets an address for exactly this file, and the page shows it once it has arrived", async () => {
    const cookie = await h.signUp("film@example.com");
    const editor = await h.createPage(cookie, "wedding", "film-nikah");
    const { key, url } = await (await start(editor, cookie)).json<Started>();
    const address = new URL(url);
    expect(address.origin + address.pathname).toBe(`https://videos.test${pathOf(key)}`);
    expect(address.searchParams.get("X-Amz-SignedHeaders")).toBe("content-length;content-type;host");

    expect(await finish(editor, cookie, key)).toBe("video_failed");
    h.videoFiles.set(pathOf(key), mp4(150));
    expect(await finish(editor, cookie, key)).toBe("video_failed");
    h.videoFiles.set(pathOf(key), text("<script>".padEnd(200)));
    expect(await finish(editor, cookie, key)).toBe("video_type");
    expect((await pageOf(editor, cookie)).video).toBeNull();

    h.videoFiles.set(pathOf(key), mp4());
    expect(await finish(editor, cookie, key)).toBe("ok");
    const page = await pageOf(editor, cookie);
    expect(page.video?.storageKey).toBe(key);
    expect(videoCodes(page)).toEqual([{ code: "video", quantity: 1, unitAmount: 10_000 }]);
    const preview = await h.request(previewOf(editor), { cookie });
    expect(await preview.text()).toContain(`href="/video/${key}"`);
    expect(preview.headers.get("content-security-policy")).toContain("media-src 'self' blob: https://videos.test");
    const app = await h.request("/app/pages", { cookie });
    expect(app.headers.get("content-security-policy")).toContain("https://videos.test; worker-src");
  });

  test("a second video replaces the first, and taking it off deletes the file", async () => {
    const cookie = await h.signUp("film-two@example.com");
    const editor = await h.createPage(cookie, "birthday", "film-two");
    const first = await upload(editor, cookie);
    const second = await upload(editor, cookie, { ...CLIP, width: 720, height: 1280 });
    expect(h.videoFiles.has(pathOf(first))).toBe(false);
    const page = await pageOf(editor, cookie);
    expect([page.video?.storageKey, videoCodes(page).length]).toEqual([second, 1]);
    expect(await (await h.request(previewOf(editor), { cookie })).text()).toContain("aspect-[9/16]");

    await outcome(h.request(`${editor}/parts`, { method: "PUT", cookie, json: { hidden: ["video"], allowWishes: true } }));
    expect(videoCodes(await pageOf(editor, cookie))).toEqual([]);
    expect(await outcome(h.request(`${editor}/video/file`, { method: "DELETE", cookie }))).toBe("ok");
    expect(h.videoFiles.has(pathOf(second))).toBe(false);
    expect((await pageOf(editor, cookie)).video).toBeNull();
    expect((await h.request(`/video/${second}`, { cookie })).status).toBe(404);
  });

  test("what is too large, too long or too often is refused, and other people's pages stay closed", async () => {
    const cookie = await h.signUp("film-limits@example.com");
    const editor = await h.createPage(cookie, "birthday", "film-limits");
    expect(await outcome(start(editor, cookie, { ...CLIP, bytes: MAX_VIDEO_BYTES + 1 }))).toBe("video_too_large");
    expect(await outcome(start(editor, cookie, { ...CLIP, seconds: 122 }))).toBe("video_too_long");
    expect(await outcome(start(editor, cookie, { ...CLIP, width: 0 }))).toBe("invalid_input");
    const { key } = await (await start(editor, cookie, { ...CLIP, seconds: 120.4 })).json<Started>();
    h.videoFiles.set(pathOf(key), mp4());

    const other = await h.signUp("film-other@example.com");
    const theirs = await h.createPage(other, "birthday", "film-theirs");
    expect((await start(editor, other)).status).toBe(404);
    expect(await finish(theirs, other, key)).toBe("not_found");

    for (let n = 1; n < UPLOADS_PER_DAY; n += 1) expect((await start(editor, cookie)).status).toBe(200);
    expect(await outcome(start(editor, cookie))).toBe("video_tries");
  });

  test("guests watch it once the page is out and the video is paid for", async () => {
    const cookie = await h.signUp("film-guests@example.com");
    const editor = await h.createPage(cookie, "wedding", "film-guests");
    const key = await upload(editor, cookie);
    await outcome(h.request(`${editor}/video`, { method: "PUT", cookie, json: { link: "https://youtu.be/aqz-KE-bpKQ" } }));
    const watch = (as?: string) => h.request(`/video/${key}`, as ? { cookie: as } : {});
    expect((await watch()).status).toBe(404);
    const own = await watch(cookie);
    expect([own.status, own.headers.get("cache-control")]).toEqual([302, "private, no-store"]);

    // Out, but the video came later and was not paid for: until then guests get the link to YouTube.
    await slugStatus("film-guests", `status = 'published', granted_items = '{"invitation":1}'`);
    expect((await watch()).status).toBe(404);
    const unpaid = await (await h.request("/u/film-guests")).text();
    expect([unpaid.includes(key), unpaid.includes("data-video=")]).toEqual([false, true]);

    await slugStatus("film-guests", `granted_items = '{"invitation":1,"video":1}'`);
    const guest = await watch();
    expect(guest.status).toBe(302);
    expect(guest.headers.get("location")).toStartWith(`https://videos.test${pathOf(key)}?X-Amz-Algorithm=`);
    const paid = await (await h.request("/u/film-guests")).text();
    expect([paid.includes(`/video/${key}`), paid.includes("data-video=")]).toEqual([true, false]);
  });

  test("nobody sees the video of a card before it opens", async () => {
    const cookie = await h.signUp("film-card@example.com");
    const editor = await h.createPage(cookie, "valentine", "film-card");
    const key = await upload(editor, cookie);
    await slugStatus("film-card", `status = 'published', granted_items = '{"card":1,"video":1}', opens_at = '2027-02-14T08:00', opens_zone = 'Asia/Jakarta'`);
    expect((await h.request(`/video/${key}`)).status).toBe(404);
    h.setNow("2027-02-14T01:00:00.000Z");
    expect((await h.request(`/video/${key}`)).status).toBe(302);
    h.setNow("2027-01-10T03:00:00.000Z");
  });

  test("the daily job clears given-up uploads and drafts left behind, not pages that are out", async () => {
    const cookie = await h.signUp("film-daily@example.com");
    const drafts = await Promise.all(["film-old", "film-new", "film-out"].map((slug) => h.createPage(cookie, "birthday", slug)));
    const [old = "", recent = "", out = ""] = drafts;
    const keys = [await upload(old, cookie), await upload(recent, cookie), await upload(out, cookie)];
    const { key: left } = await (await start(recent, cookie)).json<Started>();
    h.videoFiles.set(pathOf(left), mp4());
    await slugStatus("film-old", "updated_at = '2027-01-01T00:00:00.000Z'");
    await slugStatus("film-new", "updated_at = '2027-01-20T00:00:00.000Z'");
    await slugStatus("film-out", "status = 'published', published_at = '2027-01-01T00:00:00.000Z', updated_at = '2027-01-01T00:00:00.000Z'");
    const store = videoStoreFromEnv(h.env, h.videoStorage);
    await runDailyJobs(createDb(h.db), "2027-02-05T18:00:00.000Z", h.media, store);
    expect([...keys, left].map((key) => h.videoFiles.has(pathOf(key)))).toEqual([false, true, true, false]);
    const rows = await h.db.prepare("SELECT storage_key AS key FROM page_videos WHERE storage_key IN (?, ?, ?, ?)").bind(...keys, left).all<{ key: string }>();
    expect(rows.results.map((row) => row.key).sort()).toEqual(keys.slice(1).sort());
  });

  test("without a video storage only the link is offered", async () => {
    expect(videoStoreFromEnv({ VIDEO_R2_ENDPOINT: "https://videos.test" })).toBeNull();
  });
});
