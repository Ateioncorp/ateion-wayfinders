import { describe, expect, it } from "vitest";
import { appCodeSchema, recoveryCodeSchema, registerSchema } from "./schemas";

const valid = {
  displayName: "Asha",
  email: " asha@example.test ",
  password: "long enough pw",
  adultDeclared: true,
  acceptTerms: true,
};

describe("registerSchema", () => {
  it("accepts a complete form and trims the email", () => {
    expect(registerSchema.parse(valid).email).toBe("asha@example.test");
  });

  it.each([
    ["adultDeclared", false],
    ["acceptTerms", false],
    ["password", "too short"],
    ["password", "Password@123"],
    ["password", "asha@example1"],
    ["email", "asha"],
    ["displayName", "  "],
    ["displayName", "12345"],
    ["displayName", "<b>Asha</b>"],
  ])("refuses a bad %s", (field, value) => {
    const result = registerSchema.safeParse({ ...valid, [field]: value });
    expect(result.error?.issues[0]?.path).toEqual([field]);
  });
});

it("cleans up codes the way people type them", () => {
  expect(appCodeSchema.parse({ code: "123 456" }).code).toBe("123456");
  expect(recoveryCodeSchema.parse({ code: "abcde-23456" }).code).toBe("ABCDE23456");
  expect(appCodeSchema.safeParse({ code: "12345" }).success).toBe(false);
});
