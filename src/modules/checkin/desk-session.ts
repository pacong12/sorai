import { issuePass, passValid } from "../../lib/page-pass";

const DESK_HOURS = 12;

export const deskCookieName = (pageId: number) => `desk_${pageId}`;

/** F-26: a receptionist's desk pass for one page. A new PIN signs every desk out. */
export const issueDeskPass = (secret: string, pageId: number, pinHash: string, nowIso: string) => issuePass(secret, pageId, pinHash, nowIso, DESK_HOURS);
export const deskPassValid = passValid;
