import { createHash, timingSafeEqual } from "crypto";

// Paynow signs every status message: SHA512 of all field values (in the order received,
// excluding "hash") followed by the integration key, upper-case hex.
export function verifyPaynowParams(params: URLSearchParams): boolean {
  const key = process.env.PAYNOW_INTEGRATION_KEY;
  const received = params.get("hash");
  if (!key || !received) return false;

  let concatenated = "";
  for (const [name, value] of params) {
    if (name.toLowerCase() !== "hash") concatenated += value;
  }

  const expected = Buffer.from(
    createHash("sha512").update(concatenated + key).digest("hex").toUpperCase()
  );
  const actual = Buffer.from(received.toUpperCase());
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

const PAID = ["paid", "awaiting delivery", "delivered"];
const FAILED = ["failed", "cancelled"];

export const isPaidStatus = (s: string) => PAID.includes(s.toLowerCase());
export const isFailedStatus = (s: string) => FAILED.includes(s.toLowerCase());
