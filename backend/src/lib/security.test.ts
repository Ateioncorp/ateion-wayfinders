import { describe, expect, it } from "vitest";
import { decrypt, encrypt, randomCode, randomToken, safeEqual, sha256 } from "./crypto.js";
import { hashPassword, verifyPassword } from "./password.js";
import {
  signAccessToken,
  signMfaChallenge,
  verifyAccessToken,
  verifyMfaChallenge,
} from "./tokens.js";
import { currentStep, generateTotpSecret, matchTotp, totpCode, totpUri } from "./totp.js";

// RFC 6238 appendix B, SHA-1 secret "12345678901234567890" in base32; last 6 digits of each code.
const RFC_SECRET = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";

describe("totp", () => {
  it.each([
    [59, "287082"],
    [1111111109, "081804"],
    [1234567890, "005924"],
    [2000000000, "279037"],
  ])("matches the RFC test vector at %i seconds", (seconds, code) => {
    expect(totpCode(RFC_SECRET, currentStep(seconds * 1000))).toBe(code);
  });

  it("accepts one step of clock drift, not two", () => {
    const now = 1_700_000_000_000;
    const step = currentStep(now);
    expect(matchTotp(RFC_SECRET, totpCode(RFC_SECRET, step - 1), now)).toBe(step - 1);
    expect(matchTotp(RFC_SECRET, totpCode(RFC_SECRET, step + 1), now)).toBe(step + 1);
    expect(matchTotp(RFC_SECRET, totpCode(RFC_SECRET, step - 2), now)).toBeNull();
  });

  it("creates 160-bit secrets and an app link", () => {
    const secret = generateTotpSecret();
    expect(secret).toMatch(/^[A-Z2-7]{32}$/);
    expect(totpUri(secret, "a@b.test")).toContain(`secret=${secret}`);
  });
});

describe("crypto", () => {
  it("round-trips encrypted values and uses a new IV each time", () => {
    const first = encrypt("secret");
    expect(first).not.toBe(encrypt("secret"));
    expect(decrypt(first)).toBe("secret");
  });

  it("refuses tampered data", () => {
    const [version, iv, tag, data] = encrypt("secret").split(".");
    const flipped = data!.startsWith("A") ? `B${data!.slice(1)}` : `A${data!.slice(1)}`;
    expect(() => decrypt([version, iv, tag, flipped].join("."))).toThrow();
  });

  it("makes recovery codes without look-alike characters", () => {
    const codes = Array.from({ length: 200 }, () => randomCode());
    expect(codes.every((code) => /^[A-HJKMNP-Z2-9]{10}$/.test(code))).toBe(true);
    expect(new Set(codes).size).toBe(200);
  });

  it("makes long random tokens and stable hashes", () => {
    expect(randomToken()).toMatch(/^[\w-]{43}$/);
    expect(sha256("a")).toBe(sha256("a"));
    expect(safeEqual("abc", "abc")).toBe(true);
    expect(safeEqual("abc", "abd")).toBe(false);
  });
});

describe("password", () => {
  it("verifies the right password only", async () => {
    const hash = await hashPassword("correct horse battery");
    expect(hash).toMatch(/^\$argon2id\$/);
    await expect(verifyPassword(hash, "correct horse battery")).resolves.toBe(true);
    await expect(verifyPassword(hash, "wrong")).resolves.toBe(false);
  });

  it("refuses when there is no stored hash", async () => {
    await expect(verifyPassword(null, "anything")).resolves.toBe(false);
  });
});

describe("tokens", () => {
  it("never accepts one kind of token as another", async () => {
    const challenge = await signMfaChallenge("user-1");
    const access = await signAccessToken("session-1");
    await expect(verifyAccessToken(challenge)).resolves.toBeNull();
    await expect(verifyMfaChallenge(access)).resolves.toBeNull();
    await expect(verifyAccessToken(access)).resolves.toBe("session-1");
  });
});
