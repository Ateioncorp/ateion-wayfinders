import { describe, expect, it } from "vitest";
import { isCommonPassword, isPersonalPassword } from "./passwordRules.js";

describe("password rules", () => {
  it.each([
    "1234567890", "0987654321", "aaaaaaaaaa", "abababababab", "qwertyuiop", "qwerty12345",
    "abcdefghij", "Password@123", "P@ssw0rd2024", "passwordpassword", "Welcome@2024",
    "india@12345", "Admin!!!!!!", "12345password", "wayfinders1!",
  ])("refuses %s", (password) => expect(isCommonPassword(password)).toBe(true)); // prettier-ignore

  it.each([
    "correct horse battery", "my password is a secret poem", "Tr4in-window-Seat", "k7#mQz!2vLp9",
    "मेरा पासवर्ड लंबा है", "blue mango 4 umbrella",
  ])("accepts %s", (password) => expect(isCommonPassword(password)).toBe(false)); // prettier-ignore

  it("refuses the person's own name or email with a little added", () => {
    const details = ["asha.verma@example.test", "Asha Verma"];
    expect(isPersonalPassword("AshaVerma1999", details)).toBe(true);
    expect(isPersonalPassword("asha.verma@2024", details)).toBe(true);
    expect(isPersonalPassword("asha likes long train rides", details)).toBe(false);
    expect(isPersonalPassword("correct horse battery", details)).toBe(false);
  });
});
