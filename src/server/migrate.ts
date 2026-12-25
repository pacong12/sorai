import type { Database } from "bun:sqlite";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** Applies the files of drizzle/ that this database has not seen, in order; each one completely or not at all. */
export function migrate(sqlite: Database, folder: string): string[] {
  // The name and columns that wrangler uses, so a D1 export continues where it was.
  sqlite.run("CREATE TABLE IF NOT EXISTS d1_migrations (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT UNIQUE, applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL)");
  const applied = new Set(sqlite.query<{ name: string }, []>("SELECT name FROM d1_migrations").all().map(({ name }) => name));
  const pending = readdirSync(folder)
    .filter((file) => file.endsWith(".sql") && !applied.has(file))
    .sort();
  for (const file of pending) {
    const statements = readFileSync(join(folder, file), "utf8").split("--> statement-breakpoint");
    sqlite.transaction(() => {
      for (const statement of statements) if (statement.trim()) sqlite.run(statement);
      sqlite.run("INSERT INTO d1_migrations (name) VALUES (?)", [file]);
    })();
  }
  return pending;
}
