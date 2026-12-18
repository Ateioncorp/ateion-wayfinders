import { describe, expect, it } from "vitest";
import { googleLoginBody, mfaLoginBody } from "./auth.validators.js";

describe("mfaLoginBody", () => {
  const base = { challengeToken: "token" };

  it("accepts a recovery code in any reasonable form", () => {
    const parsed = mfaLoginBody.parse({ ...base, recoveryCode: " abcde-23456 " });
    expect(parsed.recoveryCode).toBe("ABCDE23456");
  });

  it("refuses look-alike characters the codes never contain", () => {
    expect(mfaLoginBody.safeParse({ ...base, recoveryCode: "ABCDE-0O1IL" }).success).toBe(false);
  });

  it("needs exactly one of code and recovery code", () => {
    expect(mfaLoginBody.safeParse({ ...base, code: "123456" }).success).toBe(true);
    expect(mfaLoginBody.safeParse(base).success).toBe(false);
    expect(
      mfaLoginBody.safeParse({ ...base, code: "123456", recoveryCode: "ABCDE23456" }).success,
    ).toBe(false);
  });
});

describe("googleLoginBody", () => {
  it("needs a token; the 18+ fields are optional until the account is created", () => {
    expect(googleLoginBody.safeParse({ idToken: "x" }).success).toBe(true);
    expect(googleLoginBody.safeParse({ idToken: "" }).success).toBe(false);
  });
});
