import { isIP } from "node:net";

function ipv4ToNumber(ip: string): number {
  return ip.split(".").reduce((acc, part) => acc * 256 + Number(part), 0);
}

const IPV4_BLOCKED_RANGES: Array<[string, number]> = [
  ["0.0.0.0", 8], // "this network"
  ["10.0.0.0", 8], // mạng riêng
  ["100.64.0.0", 10], // CGNAT
  ["127.0.0.0", 8], // loopback
  ["169.254.0.0", 16], // link-local, gồm metadata đám mây 169.254.169.254
  ["172.16.0.0", 12], // mạng riêng
  ["192.0.0.0", 24], // IETF
  ["192.168.0.0", 16], // mạng riêng
  ["198.18.0.0", 15], // benchmark
  ["224.0.0.0", 3], // multicast + dự trữ (224.0.0.0 - 255.255.255.255)
];

function isBlockedIpv4(ip: string): boolean {
  const value = ipv4ToNumber(ip);
  return IPV4_BLOCKED_RANGES.some(([base, bits]) => {
    const size = 2 ** (32 - bits);
    const start = ipv4ToNumber(base);
    return value >= start && value < start + size;
  });
}

function isBlockedIpv6(ip: string): boolean {
  const lower = ip.toLowerCase().split("%")[0];
  // IPv4 nhúng trong IPv6 (::ffff:10.0.0.1)
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(lower);
  if (mapped) return isBlockedIpv4(mapped[1]);
  if (lower === "::" || lower === "::1") return true;
  const firstHextet = parseInt(lower.split(":")[0] || "0", 16);
  return (
    (firstHextet & 0xfe00) === 0xfc00 || // fc00::/7 unique local
    (firstHextet & 0xffc0) === 0xfe80 || // fe80::/10 link-local
    (firstHextet & 0xff00) === 0xff00 // ff00::/8 multicast
  );
}

/** true nếu chuỗi là địa chỉ IP thuộc dải nội bộ/loopback/dự trữ. Chuỗi không phải IP trả về false. */
export function isPrivateIpAddress(ip: string): boolean {
  const version = isIP(ip.split("%")[0]);
  if (version === 4) return isBlockedIpv4(ip);
  if (version === 6) return isBlockedIpv6(ip);
  return false;
}

/** Tên máy chỉ có nghĩa trong mạng nội bộ. */
export function isInternalHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  return (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    !host.includes(".") // tên máy trần như "postgres", "redis"
  );
}
