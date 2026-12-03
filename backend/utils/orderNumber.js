// Customer-facing order numbers, e.g. AGT-7K3M9QX2. Random (not 1, 2, 3…) so
// the Track Order page, which only asks for the number, can't be guessed.
import crypto from "node:crypto";

export const ORDER_PREFIX = "AGT";

// No 0/O, 1/I/L — characters people mix up.
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const CODE_LENGTH = 8;
const CODE_PATTERN = new RegExp(`^[${ALPHABET}]{${CODE_LENGTH}}$`);

export function generateOrderNumber() {
  let code = "";
  while (code.length < CODE_LENGTH) {
    for (const byte of crypto.randomBytes(16)) {
      if (byte >= 248) continue; // 248 = 31 * 8 keeps every character equally likely
      code += ALPHABET[byte % ALPHABET.length];
      if (code.length === CODE_LENGTH) break;
    }
  }
  return `${ORDER_PREFIX}-${code}`;
}

// Accepts "agt-7k3m9qx2", "#AGT 7K3M9QX2", "7K3M9QX2". Returns the canonical form or null.
export function normalizeOrderNumber(input) {
  if (typeof input !== "string") return null;
  let value = input.trim().toUpperCase().replace(/[\s#_]/g, "");
  if (value.startsWith(`${ORDER_PREFIX}-`)) value = value.slice(ORDER_PREFIX.length + 1);
  else if (value.startsWith(ORDER_PREFIX) && value.length === ORDER_PREFIX.length + CODE_LENGTH) {
    value = value.slice(ORDER_PREFIX.length);
  }
  value = value.replace(/-/g, "");
  return CODE_PATTERN.test(value) ? `${ORDER_PREFIX}-${value}` : null;
}
