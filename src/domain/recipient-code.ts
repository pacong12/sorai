// 31 symbols without look-alikes (0/O, 1/I/L): 31^8 ≈ 8.5e11 codes.
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const CODE_LENGTH = 8;
// Largest multiple of 31 below 256; rejecting bytes above it keeps symbols uniform.
const UNBIASED_LIMIT = 248;
const CODE_PATTERN = /^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{8}$/;

type RandomFill = (bytes: Uint8Array) => Uint8Array;
const cryptoFill: RandomFill = (bytes) => crypto.getRandomValues(bytes);

export function generateRecipientCode(random: RandomFill = cryptoFill): string {
  let code = "";
  while (code.length < CODE_LENGTH) {
    for (const byte of random(new Uint8Array(CODE_LENGTH * 2))) {
      if (byte >= UNBIASED_LIMIT) continue;
      code += ALPHABET.charAt(byte % ALPHABET.length);
      if (code.length === CODE_LENGTH) break;
    }
  }
  return code;
}

export function isRecipientCode(value: string): boolean {
  return CODE_PATTERN.test(value);
}
