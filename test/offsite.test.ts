import { afterEach, beforeEach, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import door from "../backup-worker/index";
import { open, seal } from "../src/server/backup-crypto";
import { offsiteFrom, sendOffsite, type Offsite } from "../src/server/offsite";

const KEY = Buffer.alloc(32, 7).toString("base64");
const target: Offsite = { url: "https://door.test", token: "write", key: KEY };
let data: string;
let stored: Map<string, Uint8Array<ArrayBuffer>>;

const bucket = {
  async put(key: string, body: ReadableStream, options: { onlyIf?: { etagDoesNotMatch?: string } }) {
    if (options.onlyIf?.etagDoesNotMatch === "*" && stored.has(key)) return null;
    stored.set(key, new Uint8Array(await new Response(body).arrayBuffer()));
    return { key };
  },
  async get(key: string) {
    const bytes = stored.get(key);
    return bytes ? { body: new Response(bytes).body } : null;
  },
  async list({ prefix }: { prefix: string }) {
    return { objects: [...stored.keys()].filter((key) => key.startsWith(prefix)).map((key) => ({ key })), truncated: false };
  },
} as unknown as R2Bucket;
const ask = (path: string, init: RequestInit = {}) => door.fetch(new Request(`https://door.test/${path}`, init), { BACKUPS: bucket, WRITE_TOKEN: "write", READ_TOKEN: "read" });
const as = (token: string) => ({ headers: { Authorization: `Bearer ${token}` } });
const send = (url: string, init: RequestInit) => ask(url.slice("https://door.test/".length), init);
const backup = (day: string, through: typeof send = send) => sendOffsite(target, data, join(data, "copy.sqlite"), new Date(`${day}T18:00:00Z`), through);

beforeEach(() => {
  stored = new Map();
  data = mkdtempSync(join(tmpdir(), "offsite-"));
  for (const folder of ["files/media", "files/music", "backups"]) mkdirSync(join(data, folder), { recursive: true });
  writeFileSync(join(data, "copy.sqlite"), "the database");
  writeFileSync(join(data, "files/media/photo-1"), "a photo");
  writeFileSync(join(data, "files/music/song-1"), "a song");
});
afterEach(() => rmSync(data, { recursive: true, force: true }));

test("the database and the files leave encrypted and come back the same", async () => {
  expect(await backup("2027-01-01")).toEqual({ files: 2 });
  expect([...stored.keys()].sort()).toEqual(["db/2027-01-01T1800.enc", "files/2027-01-01/media/photo-1", "files/2027-01-01/music/song-1"]);
  const photo = stored.get("files/2027-01-01/media/photo-1")!;
  expect(new TextDecoder().decode(photo)).not.toContain("photo");
  expect(new TextDecoder().decode(await open(photo, KEY))).toBe("a photo");
  const res = await ask("db/2027-01-01T1800.enc", as("read"));
  expect(new TextDecoder().decode(await open(new Uint8Array(await res.arrayBuffer()), KEY))).toBe("the database");
});

test("a wrong key or a changed byte is refused", async () => {
  const sealed = await seal(new TextEncoder().encode("secret"), KEY);
  await expect(open(sealed, Buffer.alloc(32, 8).toString("base64"))).rejects.toThrow();
  sealed[20]! ^= 1;
  await expect(open(sealed, KEY)).rejects.toThrow();
  await expect(seal(sealed, "short")).rejects.toThrow("32 bytes");
});

test("a file is sent again before its copy expires, and never once it is deleted", async () => {
  await backup("2027-01-01");
  expect(await backup("2027-01-02")).toEqual({ files: 0 });
  rmSync(join(data, "files/media/photo-1"));
  expect(await backup("2027-01-21")).toEqual({ files: 1 });
  expect(stored.has("files/2027-01-21/music/song-1")).toBe(true);
  expect(readFileSync(join(data, "backups/offsite.json"), "utf8")).not.toContain("photo-1");
});

test("a refused upload fails loudly, keeps what went well and is tried again", async () => {
  const failing: typeof send = (url, init) => (url.includes("song") ? Promise.resolve(new Response("", { status: 500 })) : send(url, init));
  await expect(backup("2027-01-01", failing)).rejects.toThrow("500");
  expect(await backup("2027-01-02")).toEqual({ files: 2 - Number(stored.has("files/2027-01-01/media/photo-1")) });
});

test("the server's token can add but not read, list, replace or delete", async () => {
  const put = (path: string, token: string, body = "x") => ask(path, { method: "PUT", body, ...as(token) });
  expect((await put("db/a.enc", "write", "first")).status).toBe(201);
  expect((await put("db/a.enc", "write", "second")).status).toBe(409);
  expect(new TextDecoder().decode(stored.get("db/a.enc"))).toBe("first");
  expect((await ask("db/a.enc", as("write"))).status).toBe(403);
  expect((await ask("?prefix=db/", as("write"))).status).toBe(403);
  expect((await ask("db/a.enc", { method: "DELETE", ...as("write") })).status).toBe(405);
  for (const token of ["read", "wrong", ""]) expect((await put("db/b.enc", token)).status).toBe(403);
  for (const path of ["other/a", "db/", "db/..%2Fa", "files/.hidden", "db//a"]) expect((await put(path, "write")).status).toBe(400);
  expect(await (await ask("?prefix=db/", as("read"))).json()).toEqual({ keys: ["db/a.enc"], cursor: null });
  expect((await ask("db/none", as("read"))).status).toBe(404);
});

test("nothing is sent until all three settings are there", () => {
  expect(offsiteFrom({ BACKUP_URL: "https://door.test/", BACKUP_TOKEN: "t" })).toBeNull();
  expect(offsiteFrom({ BACKUP_URL: "https://door.test/", BACKUP_TOKEN: "t", BACKUP_KEY: "k" })).toEqual({ url: "https://door.test", token: "t", key: "k" });
});
