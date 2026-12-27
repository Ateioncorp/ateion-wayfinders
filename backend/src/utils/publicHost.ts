import { BlockList, isIP } from "node:net";

/** Addresses that only exist inside a network. Our servers must never call them for a visitor or editor. */
const PRIVATE = new BlockList();
for (const [net, bits] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10], // shared carrier space
  ["127.0.0.0", 8],
  ["169.254.0.0", 16], // link-local, includes cloud metadata services
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["224.0.0.0", 4], // multicast
  ["240.0.0.0", 4],
] as const) {
  PRIVATE.addSubnet(net, bits, "ipv4");
}
for (const [net, bits] of [
  ["::", 128],
  ["::1", 128],
  ["64:ff9b::", 96], // translates to IPv4
  ["fc00::", 7], // unique local
  ["fe80::", 10], // link-local
  ["ff00::", 8], // multicast
] as const) {
  PRIVATE.addSubnet(net, bits, "ipv6");
}

/** true for a private, loopback, link-local or otherwise non-public IP address. Unknown text counts as private. */
export const isPrivateAddress = (address: string): boolean => {
  const bare = address.replace(/^\[|\]$/g, "").split("%")[0]!;
  const version = isIP(bare);
  if (version === 0) return true;
  // ::ffff:127.0.0.1 is IPv4 wearing an IPv6 coat.
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(bare)?.[1];
  if (mapped) return PRIVATE.check(mapped, "ipv4");
  return PRIVATE.check(bare, version === 4 ? "ipv4" : "ipv6");
};

/**
 * A host we can tell is internal without asking DNS: an IP address in a private range, or a name
 * such as localhost. Names that merely resolve to private addresses are caught later, when the
 * link checker looks them up.
 */
export const isInternalHostName = (hostname: string): boolean => {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  if (host === "localhost" || host.endsWith(".localhost")) return true;
  if (host.endsWith(".local") || host.endsWith(".internal") || host.endsWith(".lan")) return true;
  if (!host.includes(".") && isIP(host.replace(/^\[|\]$/g, "")) === 0) return true; // "intranet"
  return isIP(host.replace(/^\[|\]$/g, "")) !== 0 && isPrivateAddress(host);
};
