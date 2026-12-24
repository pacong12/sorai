import type { Db } from "./db/client";

export type Bindings = {
  DB: D1Database;
  BASE_URL: string;
  BETTER_AUTH_SECRET: string;
  IP_HASH_SALT: string;
};

export type CurrentUser = { id: string; email: string; name: string };

export type AppEnv = {
  Bindings: Bindings;
  Variables: {
    db: Db;
    now: () => string;
    user: CurrentUser;
  };
};
