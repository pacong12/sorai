export const MAX_LOCK_QUESTION = 120;
export const MAX_LOCK_ANSWER = 60;
const MIN_ANSWER = 2;

/** T-111: "12/05/2020", "12-05-2020" and "12 05 2020" are one answer, and so are "Pasta Bar" and "pasta bar". Null when too little is left to guard anything. */
export function lockAnswer(typed: string): string | null {
  const plain = typed.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, "");
  return [...plain].length >= MIN_ANSWER ? plain : null;
}
