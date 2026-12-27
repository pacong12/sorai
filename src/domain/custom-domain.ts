/** T-119: a page under a domain of its owner, such as www.dimasrani.com. */
export const MAX_HOSTNAME = 100;
const LABEL = /^(?!-)[a-z0-9-]{1,63}(?<!-)$/;
/** Addresses that stay inside a network, or that nobody can own. */
const RESERVED = ["localhost", "local", "internal", "test", "example", "invalid", "onion", "arpa"];

/** "https://WWW.DimasRani.com/" → "www.dimasrani.com". null when it is not a domain that can be used. */
export function cleanHostname(input: string, ownHost: string): string | null {
  const typed = input.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/[/?#].*$/, "").replace(/\.$/, "");
  if (typed.includes("@")) return null;
  let host: string;
  try {
    // Turns letters outside ASCII into what the domain name system knows.
    host = new URL(`https://${typed}`).hostname;
  } catch {
    return null;
  }
  const labels = host.split(".");
  const last = labels.at(-1) ?? "";
  if (host.length > MAX_HOSTNAME || labels.length < 2 || !labels.every((label) => LABEL.test(label))) return null;
  if (/^\d+$/.test(last) || RESERVED.includes(last)) return null;
  const own = ownHost.replace(/^www\./, "");
  return host === own || host.endsWith(`.${own}`) ? null : host;
}

/** The part to fill in as "name" at most domain sellers: "www", or "@" for the bare domain. Two-part endings such as .my.id count as one. */
export function recordName(host: string): string {
  const labels = host.split(".");
  const [second = "", last = ""] = labels.slice(-2);
  const ending = last.length === 2 && /^(com|co|or|ac|sch|web|my|biz|net|org|go|desa)$/.test(second) ? 3 : 2;
  return labels.slice(0, -ending).join(".") || "@";
}

export const DOMAIN_STATES = ["waiting", "active", "problem"] as const;
export type DomainState = (typeof DOMAIN_STATES)[number];
