// Brings back the newest backup: bun run backup:restore <empty folder> (docs/DEPLOY-VPS.md). Reads BACKUP_URL, BACKUP_READ_TOKEN and BACKUP_KEY.
import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { open } from "../src/server/backup-crypto";
import { openDatabase } from "../src/server/sqlite-d1";

const { BACKUP_URL: url, BACKUP_READ_TOKEN: token, BACKUP_KEY: key } = process.env;
const folder = process.argv[2];
if (!url || !token || !key || !folder) throw new Error("Usage: BACKUP_URL=… BACKUP_READ_TOKEN=… BACKUP_KEY=… bun run backup:restore <empty folder>");
const target = resolve(folder);
if (existsSync(target) && readdirSync(target).length > 0) throw new Error(`${target} is not empty`);

async function ask(path: string): Promise<Response> {
  const res = await fetch(`${url}/${path}`, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return res;
}
async function list(prefix: string): Promise<string[]> {
  const keys: string[] = [];
  let cursor: string | null = null;
  do {
    const page = (await (await ask(`?prefix=${prefix}${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`)).json()) as { keys: string[]; cursor: string | null };
    keys.push(...page.keys);
    cursor = page.cursor;
  } while (cursor);
  return keys.sort();
}
async function save(name: string, path: string): Promise<void> {
  const bytes = await open(new Uint8Array(await (await ask(name)).arrayBuffer()), key ?? "");
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, bytes);
}

const newest = (await list("db/")).at(-1);
if (!newest) throw new Error("There is no backup");
await save(newest, join(target, "db.sqlite"));
// Sorted by day, so the newest copy of a file is the one that stays.
const files = new Map((await list("files/")).map((name) => [name.split("/").slice(2).join("/"), name]));
for (const [path, name] of files) await save(name, join(target, "files", path));

const db = openDatabase(join(target, "db.sqlite"));
const check = db.query("PRAGMA integrity_check").get() as { integrity_check: string };
const count = (table: string) => (db.query(`SELECT count(*) AS n FROM ${table}`).get() as { n: number }).n;
const missing = (db.query("SELECT storage_key AS k FROM media").all() as { k: string }[]).filter(({ k }) => !files.has(`media/${k}`)).length;
console.log(`${newest}: database ${check.integrity_check}, ${count("user")} accounts, ${count("pages")} pages, ${count("orders")} orders, ${files.size} files, ${missing} photos missing`);
db.close();
