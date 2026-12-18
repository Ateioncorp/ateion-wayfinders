import { createHmac, randomBytes } from "node:crypto";

// RFC 6238 time-based codes (SHA-1, 6 digits, 30 seconds): what authenticator apps use.
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const STEP_SECONDS = 30;

const base32Encode = (buffer: Buffer) => {
  let bits = "";
  for (const byte of buffer) bits += byte.toString(2).padStart(8, "0");
  return (bits.match(/.{1,5}/g) ?? [])
    .map((chunk) => ALPHABET[parseInt(chunk.padEnd(5, "0"), 2)])
    .join("");
};

const base32Decode = (text: string) => {
  let bits = "";
  for (const char of text.replace(/=+$/, "").toUpperCase()) {
    const index = ALPHABET.indexOf(char);
    if (index === -1) throw new Error("Invalid base32 secret");
    bits += index.toString(2).padStart(5, "0");
  }
  return Buffer.from((bits.match(/.{8}/g) ?? []).map((byte) => parseInt(byte, 2)));
};

export const generateTotpSecret = () => base32Encode(randomBytes(20));

export const totpCode = (secret: string, step: number) => {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const digest = createHmac("sha1", base32Decode(secret)).update(counter).digest();
  const offset = digest[digest.length - 1]! & 0x0f;
  const value = digest.readUInt32BE(offset) & 0x7fffffff;
  return String(value % 1_000_000).padStart(6, "0");
};

export const currentStep = (now = Date.now()) => Math.floor(now / 1000 / STEP_SECONDS);

/**
 * Returns the time step the code belongs to, or null. Accepts one step either side for clock
 * drift. Callers store the step and refuse it next time, so a code cannot be used twice.
 */
export const matchTotp = (secret: string, code: string, now = Date.now()): number | null => {
  const step = currentStep(now);
  for (const candidate of [step, step - 1, step + 1]) {
    if (totpCode(secret, candidate) === code) return candidate;
  }
  return null;
};

export const totpUri = (secret: string, accountEmail: string) =>
  `otpauth://totp/${encodeURIComponent(`ATEION Wayfinders:${accountEmail}`)}?${new URLSearchParams({
    secret,
    issuer: "ATEION Wayfinders",
  })}`;
