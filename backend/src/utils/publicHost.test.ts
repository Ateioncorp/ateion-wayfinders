import { describe, expect, it } from "vitest";
import { isInternalHostName, isPrivateAddress } from "./publicHost.js";

describe("isPrivateAddress", () => {
  it.each([
    "127.0.0.1",
    "10.1.2.3",
    "172.16.0.1",
    "172.31.255.255",
    "192.168.1.1",
    "169.254.169.254", // cloud metadata
    "100.64.0.1",
    "0.0.0.0",
    "224.0.0.1",
    "::1",
    "::",
    "fe80::1",
    "fd12:3456::1",
    "::ffff:127.0.0.1",
    "::ffff:169.254.169.254",
    "not an address",
  ])("refuses %s", (address) => expect(isPrivateAddress(address)).toBe(true));

  it.each(["8.8.8.8", "172.32.0.1", "93.184.216.34", "2606:4700:4700::1111", "::ffff:8.8.8.8"])(
    "allows %s",
    (address) => expect(isPrivateAddress(address)).toBe(false),
  );
});

describe("isInternalHostName", () => {
  it.each([
    "localhost",
    "app.localhost",
    "printer.local",
    "db.internal",
    "intranet",
    "127.0.0.1",
    "[::1]",
    "10.0.0.5",
  ])("refuses %s", (host) => expect(isInternalHostName(host)).toBe(true));

  it.each(["example.com", "www.mit.edu", "8.8.8.8", "[2606:4700:4700::1111]"])(
    "allows %s",
    (host) => expect(isInternalHostName(host)).toBe(false),
  );
});
