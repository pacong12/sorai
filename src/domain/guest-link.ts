import { isRecipientCode } from "./recipient-code";

const MAX_NAME_PART = 40;
const COMBINING_MARKS = /[̀-ͯ]/g;
const NON_ALPHANUMERIC = /[^a-z0-9]+/g;
const EDGE_HYPHENS = /^-+|-+$/g;
const TRAILING_CODE = /(?:^|-)([a-z0-9]{8})$/;

/** "H. Ahmad, S.Pd." -> "h-ahmad-s-pd"; empty when nothing readable is left. */
export function guestNamePart(name: string): string {
  return name
    .normalize("NFKD")
    .replace(COMBINING_MARKS, "")
    .toLowerCase()
    .replace(NON_ALPHANUMERIC, "-")
    .slice(0, MAX_NAME_PART)
    .replace(EDGE_HYPHENS, "");
}

/** The name is decoration for the guest; only the trailing code identifies the recipient. */
export function guestPath(slug: string, name: string, code: string): string {
  const namePart = guestNamePart(name);
  const codePart = code.toLowerCase();
  return `/u/${slug}/${namePart ? `${namePart}-${codePart}` : codePart}`;
}

/** The address to share: on the owner's own domain it needs no "/u/<slug>" in front. */
export const shareUrl = (path: string, slug: string, baseUrl: string, hostname: string | null): string => {
  if (!hostname) return new URL(path, baseUrl).toString();
  const own = path === `/photos/${slug}` ? "/photos" : path.slice(`/u/${slug}`.length) || "/";
  return new URL(own, `https://${hostname}`).toString();
};

/** Returns the recipient code at the end of a guest segment, or null when there is none. */
export function guestCode(segment: string): string | null {
  const code = TRAILING_CODE.exec(segment.toLowerCase())?.[1]?.toUpperCase();
  return code && isRecipientCode(code) ? code : null;
}
