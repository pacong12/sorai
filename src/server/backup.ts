import type { Database } from "bun:sqlite";
import { mkdirSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";

const KEPT_DAYS = 14;
const BACKUP_NAME = /^db-\d{4}-\d{2}-\d{2}\.sqlite$/;

/** A complete copy of the database for this day. Photos are plain files next to it and are not copied. */
export function backupDatabase(sqlite: Database, folder: string, now: Date): string {
  mkdirSync(folder, { recursive: true });
  const path = join(folder, `db-${now.toISOString().slice(0, 10)}.sqlite`);
  // VACUUM INTO refuses an existing file.
  rmSync(path, { force: true });
  sqlite.run("VACUUM INTO ?", [path]);
  const old = readdirSync(folder)
    .filter((name) => BACKUP_NAME.test(name))
    .sort()
    .slice(0, -KEPT_DAYS);
  for (const name of old) rmSync(join(folder, name));
  return path;
}
