import type { Context } from "hono";
import type { AppEnv } from "../env";
import { saltedHash } from "./salted-hash";

/** Recognizes a visitor for a few minutes of counting, without keeping their address. */
export const visitorHash = (c: Context<AppEnv>): Promise<string> => saltedHash(c.req.header("cf-connecting-ip") ?? "unknown", c.env.IP_HASH_SALT);
