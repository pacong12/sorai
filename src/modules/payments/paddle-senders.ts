import { z } from "zod";
import type { Fetcher } from "./nyecan";

const FRESH_MS = 60 * 60 * 1000;
/** An unknown sender may mean that Paddle added an address, but strangers must not make us ask all the time. */
const RECHECK_MS = 60 * 1000;
const REQUEST_TIMEOUT_MS = 10_000;

const listSchema = z.object({ data: z.object({ ipv4_cidrs: z.array(z.string().regex(/^\d{1,3}(\.\d{1,3}){3}\/32$/)).min(1) }) });

type Known = { addresses: ReadonlySet<string>; askedAt: number };
/** Per way of sending, so that tests do not share a list. */
const remembered = new WeakMap<Fetcher, Map<string, Known>>();

async function askPaddle(url: string, send: Fetcher): Promise<ReadonlySet<string> | null> {
  try {
    const res = await send(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
    const parsed = listSchema.safeParse(res.ok ? await res.json() : null);
    if (parsed.success) return new Set(parsed.data.data.ipv4_cidrs.map((cidr) => cidr.slice(0, -"/32".length)));
    console.error("Paddle's address list could not be read", res.status);
  } catch (error) {
    console.error("Paddle's address list did not arrive", error);
  }
  return null;
}

/**
 * Whether a webhook comes from an address Paddle publishes at /ips. "unknown" = there is no list to compare with,
 * so the caller should let Paddle try again later. The last list stays in use while a newer one cannot be fetched.
 */
export async function paddleSender(address: string | undefined, baseUrl: string, send: Fetcher, nowMs = Date.now()): Promise<"paddle" | "stranger" | "unknown"> {
  const url = `${baseUrl}/ips`;
  const lists = remembered.get(send) ?? new Map<string, Known>();
  remembered.set(send, lists);
  let known = lists.get(url);
  const isListed = () => address !== undefined && (known?.addresses.has(address) ?? false);
  const age = known ? nowMs - known.askedAt : Infinity;
  if (age > FRESH_MS || (!isListed() && age > RECHECK_MS)) {
    const addresses = (await askPaddle(url, send)) ?? known?.addresses;
    if (!addresses) return "unknown";
    known = { addresses, askedAt: nowMs };
    lists.set(url, known);
  }
  return isListed() ? "paddle" : "stranger";
}
