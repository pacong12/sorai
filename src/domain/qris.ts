import { encode } from "uqr";

const MERCHANT_NAME = "59";
const LENGTH_AT = 2;
const VALUE_AT = 4;

/** The name the payer's bank app will show, read from the code itself (EMV: two digits of tag, two of length, the value). */
export function qrisMerchant(code: string): string | null {
  for (let at = 0; at + VALUE_AT <= code.length; ) {
    const length = Number(code.slice(at + LENGTH_AT, at + VALUE_AT));
    if (!Number.isInteger(length)) return null;
    const value = code.slice(at + VALUE_AT, at + VALUE_AT + length);
    if (code.slice(at, at + LENGTH_AT) === MERCHANT_NAME) return value.trim() || null;
    at += VALUE_AT + length;
  }
  return null;
}

/** Banks ask for four empty dots around a code. */
const EDGE = 4;

/** T-087: plain black squares, because every bank app has to read it. One path, on a white square of `size`. */
export function qrisDrawing(code: string): { size: number; path: string } {
  const { data, size } = encode(code, { ecc: "M", border: EDGE });
  return { size, path: data.flatMap((row, y) => row.flatMap((isDark, x) => (isDark ? [`M${x} ${y}h1v1h-1z`] : []))).join("") };
}
