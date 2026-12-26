import { existsSync, readdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { seal } from "./backup-crypto";

const DAY_MS = 86_400_000;
/** Copies vanish by themselves after 30 days (a rule of the bucket), so a file that is still here goes again well before. One that was deleted here is never sent again, and so is gone there within the same 30 days. */
const RESEND_DAYS = 20;
const STATE = "offsite.json";
const CONFLICT = 409;
const TIMEOUT_MS = 60_000;

export type Offsite = { url: string; token: string; key: string };
type Send = (url: string, init: RequestInit) => Promise<Response>;

/** null while the backup is not set up. */
export function offsiteFrom(settings: Record<string, string | undefined>): Offsite | null {
  const { BACKUP_URL: url, BACKUP_TOKEN: token, BACKUP_KEY: key } = settings;
  return url && token && key ? { url: url.replace(/\/$/, ""), token, key } : null;
}

const stamp = (now: Date) => now.toISOString().slice(0, 16).replace(":", "");

/** T-090: sends tonight's database, and every stored file that is new or due again, encrypted before it leaves. */
export async function sendOffsite({ url, token, key }: Offsite, data: string, database: string, now: Date, send: Send = fetch): Promise<{ files: number }> {
  const put = async (name: string, path: string) => {
    const body = await seal(new Uint8Array(readFileSync(path)), key);
    const res = await send(`${url}/${name}`, { method: "PUT", headers: { Authorization: `Bearer ${token}` }, body, signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!res.ok && res.status !== CONFLICT) throw new Error(`Backup of ${name} was refused: ${res.status}`);
  };
  await put(`db/${stamp(now)}.enc`, database);

  const folder = join(data, "files");
  const statePath = join(data, "backups", STATE);
  const before = existsSync(statePath) ? (JSON.parse(readFileSync(statePath, "utf8")) as Record<string, string>) : {};
  const names = existsSync(folder) ? readdirSync(folder, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile() && !entry.name.endsWith(".part")).map((entry) => join(entry.parentPath, entry.name).slice(folder.length + 1)) : [];
  // Only what still exists stays in the list.
  const sent: Record<string, string> = Object.fromEntries(names.flatMap((name) => (before[name] ? [[name, before[name]]] : [])));
  let files = 0;
  try {
    for (const name of names) {
      const last = sent[name];
      if (last && now.getTime() - Date.parse(last) < RESEND_DAYS * DAY_MS) continue;
      const path = join(folder, name);
      // Its owner may have deleted it a moment ago.
      if (!existsSync(path)) continue;
      await put(`files/${now.toISOString().slice(0, 10)}/${name}`, path);
      sent[name] = now.toISOString();
      files += 1;
    }
  } finally {
    writeFileSync(`${statePath}.part`, JSON.stringify(sent));
    renameSync(`${statePath}.part`, statePath);
  }
  return { files };
}
