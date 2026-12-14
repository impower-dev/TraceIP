import dns from 'node:dns/promises';
import type { IpLocation, IpNetwork } from '../src/shared/ipTypes.ts';

export interface GeoAsnResult {
  location: IpLocation | null;
  network: IpNetwork | null;
  dataSource: string;
}

interface CacheEntry {
  value: GeoAsnResult;
  expiresAt: number;
}

const CACHE_TTL_MS = 15 * 60 * 1000;
const geoCache = new Map<string, CacheEntry>();

function cleanStr(val: unknown): string | null {
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function cleanNum(val: unknown): number | null {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string' && val.trim() !== '') {
    const parsed = Number(val);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function parseAsn(val: unknown): number | null {
  if (typeof val === 'number' && Number.isInteger(val) && val > 0) {
    return val;
  }
  if (typeof val === 'string') {
    const match = val.match(/\d+/);
    if (match) {
      const parsed = Number(match[0]);
      return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
    }
  }
  return null;
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 2500): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

export async function lookupGeoAndAsn(ip: string): Promise<GeoAsnResult> {
  const now = Date.now();
  const cached = geoCache.get(ip);
  if (cached && cached.expiresAt > now) {
    return cached.value;
  }

  // Primary upstream: ipwho.is (HTTPS, no key required, city + ASN)
  try {
    const raw = (await fetchJsonWithTimeout(
      `https://ipwho.is/${encodeURIComponent(ip)}`,
    )) as Record<string, unknown>;

    if (raw && raw.success !== false) {
      const conn = (raw.connection as Record<string, unknown> | undefined) ?? {};
      const tz = (raw.timezone as Record<string, unknown> | undefined) ?? {};

      const result: GeoAsnResult = {
        location: {
          city: cleanStr(raw.city),
          region: cleanStr(raw.region),
          country: cleanStr(raw.country),
          country_code: cleanStr(raw.country_code),
          timezone: cleanStr(tz.id),
          latitude: cleanNum(raw.latitude),
          longitude: cleanNum(raw.longitude),
          accuracy_radius_km: cleanNum(raw.latitude) !== null ? 25 : null,
        },
        network: {
          isp: cleanStr(conn.isp),
          organization: cleanStr(conn.org) || cleanStr(conn.isp),
          asn: parseAsn(conn.asn),
        },
        dataSource: 'ipwhois-server',
      };

      geoCache.set(ip, { value: result, expiresAt: now + CACHE_TTL_MS });
      return result;
    }
  } catch {
    // Fall through to secondary provider
  }

  // Secondary upstream: ipapi.co
  try {
    const raw = (await fetchJsonWithTimeout(
      `https://ipapi.co/${encodeURIComponent(ip)}/json/`,
    )) as Record<string, unknown>;

    if (raw && !raw.error) {
      const result: GeoAsnResult = {
        location: {
          city: cleanStr(raw.city),
          region: cleanStr(raw.region),
          country: cleanStr(raw.country_name),
          country_code: cleanStr(raw.country_code),
          timezone: cleanStr(raw.timezone),
          latitude: cleanNum(raw.latitude),
          longitude: cleanNum(raw.longitude),
          accuracy_radius_km: cleanNum(raw.latitude) !== null ? 35 : null,
        },
        network: {
          isp: cleanStr(raw.org),
          organization: cleanStr(raw.org),
          asn: parseAsn(raw.asn),
        },
        dataSource: 'ipapi-server',
      };

      geoCache.set(ip, { value: result, expiresAt: now + CACHE_TTL_MS });
      return result;
    }
  } catch {
    // Graceful null degradation
  }

  return {
    location: null,
    network: null,
    dataSource: 'server-direct',
  };
}

export async function lookupPublicEgressIp(): Promise<string | null> {
  try {
    const raw = (await fetchJsonWithTimeout(
      'https://api64.ipify.org?format=json',
      2500,
    )) as Record<string, unknown>;
    return cleanStr(raw.ip);
  } catch {
    return null;
  }
}

export async function resolveReverseHostname(ip: string): Promise<string | null> {
  try {
    const timeout = new Promise<string[]>((_, reject) =>
      setTimeout(() => reject(new Error('DNS timeout')), 800),
    );
    const names = await Promise.race([dns.reverse(ip), timeout]);
    return names.length > 0 ? names[0] : null;
  } catch {
    return null;
  }
}
