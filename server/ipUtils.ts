import net from 'node:net';
import type { IncomingHttpHeaders } from 'node:http';
import type { IpVersion } from '../src/shared/ipTypes.ts';

/**
 * Normalizes a raw IP token:
 * - Trims whitespace and optional IPv6 square brackets (with optional port)
 * - Strips zone index (%eth0)
 * - Maps IPv4-mapped IPv6 (::ffff:203.0.113.42) to IPv4 (203.0.113.42)
 */
export function normalizeIp(raw: string | undefined | null): string | null {
  if (!raw || typeof raw !== 'string') return null;

  let candidate = raw.trim();
  if (!candidate) return null;

  // Handle [::1]:8080 or [2001:db8::1]
  if (candidate.startsWith('[')) {
    const closingIdx = candidate.indexOf(']');
    if (closingIdx === -1) return null;
    candidate = candidate.slice(1, closingIdx);
  } else {
    // Strip IPv4 :port if present (e.g., 203.0.113.42:54321)
    const firstColon = candidate.indexOf(':');
    const lastColon = candidate.lastIndexOf(':');
    if (firstColon !== -1 && firstColon === lastColon && candidate.includes('.')) {
      candidate = candidate.slice(0, firstColon);
    }
  }

  // Strip IPv6 scope/zone identifier (%eth0)
  const zoneIdx = candidate.indexOf('%');
  if (zoneIdx !== -1) {
    candidate = candidate.slice(0, zoneIdx);
  }

  if (net.isIP(candidate) === 0) {
    return null;
  }

  // Normalize IPv4-mapped IPv6 ::ffff:x.x.x.x -> x.x.x.x
  const lower = candidate.toLowerCase();
  if (lower.startsWith('::ffff:')) {
    const mapped = candidate.slice(7);
    if (net.isIPv4(mapped)) {
      return mapped;
    }
  }

  return lower;
}

export function getIpVersion(ip: string | null | undefined): IpVersion | null {
  if (!ip) return null;
  const kind = net.isIP(ip);
  if (kind === 4) return 4;
  if (kind === 6) return 6;
  return null;
}

function ipv4ToInt(ip: string): number {
  const octets = ip.split('.').map(Number);
  return (
    ((octets[0] << 24) >>> 0) +
    ((octets[1] << 16) >>> 0) +
    ((octets[2] << 8) >>> 0) +
    (octets[3] >>> 0)
  );
}

function inCidr4(ipInt: number, base: string, prefixLen: number): boolean {
  const baseInt = ipv4ToInt(base);
  const mask = prefixLen === 0 ? 0 : (~0 << (32 - prefixLen)) >>> 0;
  return (ipInt & mask) === (baseInt & mask);
}

function expandIpv6ToWords(ip: string): number[] | null {
  const lower = ip.toLowerCase();
  const [leftRaw, rightRaw] = lower.split('::');
  if (lower.split('::').length > 2) return null;

  const parseSide = (side: string): number[] | null => {
    if (!side) return [];
    const parts = side.split(':');
    const words: number[] = [];
    for (const part of parts) {
      if (part.includes('.')) {
        if (!net.isIPv4(part)) return null;
        const v4 = ipv4ToInt(part);
        words.push((v4 >>> 16) & 0xffff, v4 & 0xffff);
      } else {
        const val = parseInt(part, 16);
        if (Number.isNaN(val) || val < 0 || val > 0xffff) return null;
        words.push(val);
      }
    }
    return words;
  };

  const left = parseSide(leftRaw);
  const right = rightRaw !== undefined ? parseSide(rightRaw) : [];
  if (!left || !right) return null;

  if (rightRaw === undefined) {
    return left.length === 8 ? left : null;
  }

  const missing = 8 - (left.length + right.length);
  if (missing < 1) return null;
  return [...left, ...Array<number>(missing).fill(0), ...right];
}

/**
 * Checks RFC 6890 / IANA private, loopback, link-local, CGNAT, multicast,
 * and unspecified ranges so TraceIP never reports a private IP as public.
 */
export function isPrivateOrReservedIp(ip: string): boolean {
  const normalized = normalizeIp(ip);
  if (!normalized) return true;

  if (net.isIPv4(normalized)) {
    const ipInt = ipv4ToInt(normalized);
    return (
      inCidr4(ipInt, '0.0.0.0', 8) || // Unspecified / "This" network
      inCidr4(ipInt, '10.0.0.0', 8) || // Private RFC 1918
      inCidr4(ipInt, '100.64.0.0', 10) || // Carrier-Grade NAT RFC 6598
      inCidr4(ipInt, '127.0.0.0', 8) || // Loopback
      inCidr4(ipInt, '169.254.0.0', 16) || // Link-local
      inCidr4(ipInt, '172.16.0.0', 12) || // Private RFC 1918
      inCidr4(ipInt, '192.0.0.0', 24) || // IETF Protocol Assignments
      inCidr4(ipInt, '192.168.0.0', 16) || // Private RFC 1918
      inCidr4(ipInt, '198.18.0.0', 15) || // Benchmarking
      inCidr4(ipInt, '224.0.0.0', 4) || // Multicast
      inCidr4(ipInt, '240.0.0.0', 4) // Reserved / Broadcast
    );
  }

  const words = expandIpv6ToWords(normalized);
  if (!words) return true;

  const isAllZero = words.every((w) => w === 0);
  const isLoopback = words.slice(0, 7).every((w) => w === 0) && words[7] === 1;
  const isUniqueLocal = (words[0] & 0xfe00) === 0xfc00; // fc00::/7
  const isLinkLocal = (words[0] & 0xffc0) === 0xfe80; // fe80::/10
  const isMulticast = (words[0] & 0xff00) === 0xff00; // ff00::/8

  return isAllZero || isLoopback || isUniqueLocal || isLinkLocal || isMulticast;
}

export interface ClientIpResolution {
  ip: string | null;
  version: IpVersion | null;
  isPrivateOrLocal: boolean;
  source: 'trusted-header' | 'forwarded-chain' | 'socket' | 'none';
}

function getHeaderSingle(
  headers: IncomingHttpHeaders,
  name: string,
): string | undefined {
  const val = headers[name];
  if (Array.isArray(val)) return val[0];
  return val;
}

/**
 * Resolves the visitor's client IP from trusted platform edge headers or proxy
 * chains, walking right-to-left on X-Forwarded-For so spoofed client-prepended
 * values are not blindly accepted.
 */
export function resolveClientIp(
  headers: IncomingHttpHeaders,
  remoteAddress: string | undefined | null,
  trustedHops = 1,
): ClientIpResolution {
  // 1. Single-value trusted edge headers (Cloudflare, Fly, Nginx X-Real-IP)
  const edgeHeaderNames = [
    'cf-connecting-ip',
    'true-client-ip',
    'fly-client-ip',
    'x-real-ip',
  ];

  for (const headerName of edgeHeaderNames) {
    const raw = getHeaderSingle(headers, headerName);
    const normalized = normalizeIp(raw);
    if (normalized) {
      return {
        ip: normalized,
        version: getIpVersion(normalized),
        isPrivateOrLocal: isPrivateOrReservedIp(normalized),
        source: 'trusted-header',
      };
    }
  }

  // 2. X-Forwarded-For: take the rightmost entry before trusted proxy hops
  const xffRaw = getHeaderSingle(headers, 'x-forwarded-for');
  if (xffRaw) {
    const chain = xffRaw
      .split(',')
      .map((part) => normalizeIp(part))
      .filter((ip): ip is string => Boolean(ip));

    if (chain.length > 0) {
      const hops = Math.max(1, trustedHops);
      const targetIndex = Math.max(0, chain.length - hops);
      const chosen = chain[targetIndex];
      return {
        ip: chosen,
        version: getIpVersion(chosen),
        isPrivateOrLocal: isPrivateOrReservedIp(chosen),
        source: 'forwarded-chain',
      };
    }
  }

  // 3. Direct socket address
  const socketIp = normalizeIp(remoteAddress);
  if (socketIp) {
    return {
      ip: socketIp,
      version: getIpVersion(socketIp),
      isPrivateOrLocal: isPrivateOrReservedIp(socketIp),
      source: 'socket',
    };
  }

  return {
    ip: null,
    version: null,
    isPrivateOrLocal: true,
    source: 'none',
  };
}

/**
 * Masks an IP address for privacy-preserving logs/rate-limit keys.
 * Zeros the last IPv4 octet or truncates IPv6 to /48.
 */
export function maskIpForPrivacy(ip: string): string {
  const normalized = normalizeIp(ip);
  if (!normalized) return 'unknown';

  if (net.isIPv4(normalized)) {
    const parts = normalized.split('.');
    parts[3] = '0';
    return parts.join('.');
  }

  const words = expandIpv6ToWords(normalized);
  if (!words) return 'unknown';
  return `${words
    .slice(0, 3)
    .map((w) => w.toString(16))
    .join(':')}::/48`;
}
