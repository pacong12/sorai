import { Database, type SQLQueryBindings } from "bun:sqlite";

type Row = Record<string, unknown>;

export function openDatabase(path: string): Database {
  const sqlite = new Database(path, { create: true });
  sqlite.run("PRAGMA journal_mode = WAL");
  // D1 always enforces them.
  sqlite.run("PRAGMA foreign_keys = ON");
  sqlite.run("PRAGMA busy_timeout = 5000");
  return sqlite;
}

const binding = (value: unknown): SQLQueryBindings => {
  // D1 refuses it too; SQLite would silently store NULL.
  if (value === undefined) throw new Error("D1_TYPE_ERROR: Type 'undefined' not supported");
  return value as SQLQueryBindings;
};

/** The part of D1 this app uses, on a SQLite file: prepared statements and all-or-nothing batches. */
export function sqliteD1(sqlite: Database): D1Database {
  const totalChanges = () => (sqlite.query("SELECT total_changes() AS n").get() as { n: number }).n;

  class Statement {
    constructor(
      readonly sql: string,
      readonly params: SQLQueryBindings[] = [],
    ) {}
    bind(...values: unknown[]) {
      return new Statement(this.sql, values.map(binding));
    }
    runNow() {
      const before = totalChanges();
      const results = sqlite.query(this.sql).all(...this.params) as Row[];
      return { success: true as const, results, meta: { changes: totalChanges() - before } };
    }
    async all() {
      return this.runNow();
    }
    async run() {
      return this.runNow();
    }
    async raw() {
      return sqlite.query(this.sql).values(...this.params);
    }
    async first(column?: string) {
      const row = this.runNow().results[0];
      if (!row) return null;
      return column === undefined ? row : (row[column] ?? null);
    }
  }

  const runAll = sqlite.transaction((statements: Statement[]) => statements.map((statement) => statement.runNow()));
  const d1 = { prepare: (sql: string) => new Statement(sql), batch: async (statements: Statement[]) => runAll.immediate(statements) };
  return d1 as unknown as D1Database;
}
