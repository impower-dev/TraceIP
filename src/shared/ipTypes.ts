export type IpVersion = 4 | 6;

export type CopyFormat = 'ip' | 'json' | 'summary';

export type SecondaryStatus =
  | 'available'
  | 'unavailable_network'
  | 'check_unavailable';

export interface IpLocation {
  city: string | null;
  region: string | null;
  country: string | null;
  country_code: string | null;
  timezone: string | null;
  latitude: number | null;
  longitude: number | null;
  accuracy_radius_km: number | null;
}

export interface IpNetwork {
  isp: string | null;
  organization: string | null;
  asn: number | null;
}

export interface SecondaryIpInfo {
  ip: string | null;
  version: IpVersion;
  status: SecondaryStatus;
}

export interface IpLookupMeta {
  generated_at: string;
  data_source: string;
  resolution_mode: 'server' | 'client-egress';
  hostname?: string | null;
}

export interface IpLookupResponse {
  ip: string | null;
  version: IpVersion | null;
  isPrivateOrLocal: boolean;
  observedIp?: string | null;
  secondary?: SecondaryIpInfo | null;
  location: IpLocation | null;
  network: IpNetwork | null;
  meta: IpLookupMeta;
}

export interface ApiErrorResponse {
  error: {
    code: string;
    message: string;
  };
}

export function formatLocationLabel(location: IpLocation | null): string {
  if (!location) return 'Unavailable';
  const parts = [location.city, location.region, location.country].filter(
    (part): part is string => Boolean(part && part.trim().length > 0),
  );
  if (parts.length === 0) return 'Unavailable';
  // Deduplicate adjacent identical city/region names (e.g., Singapore, Singapore)
  const unique = parts.filter((part, idx) => idx === 0 || part !== parts[idx - 1]);
  return unique.join(', ');
}

export function formatCompactLocation(location: IpLocation | null): string {
  if (!location) return 'Location unavailable';
  const primary = location.city || location.region || location.country;
  const code = location.country_code || location.country;
  if (primary && code && primary !== code) {
    return `${primary}, ${code}`;
  }
  return primary || code || 'Location unavailable';
}

export function formatAsnLabel(network: IpNetwork | null): string {
  if (!network || network.asn === null || network.asn === undefined) {
    return 'Unavailable';
  }
  return `AS${network.asn}`;
}

export function formatIspLabel(network: IpNetwork | null): string {
  if (!network) return 'Unavailable';
  return network.isp || network.organization || 'Unavailable';
}

export function formatCopyPayload(
  data: IpLookupResponse,
  format: CopyFormat,
): string {
  if (!data.ip) {
    if (format === 'json') {
      return JSON.stringify(data, null, 2);
    }
    return 'Public IP unavailable';
  }

  if (format === 'ip') {
    return data.ip.trim();
  }

  if (format === 'json') {
    const cleanPayload = {
      ip: data.ip,
      version: data.version,
      location: data.location,
      network: data.network,
      meta: data.meta,
    };
    return JSON.stringify(cleanPayload, null, 2);
  }

  const versionLabel = data.version ? `IPv${data.version}` : 'Unknown';
  const locationLabel = formatLocationLabel(data.location);
  const ispLabel = formatIspLabel(data.network);
  const asnLabel = formatAsnLabel(data.network);
  const tzLabel = data.location?.timezone || 'Unavailable';

  return [
    `IP: ${data.ip} (${versionLabel})`,
    `Location: ${locationLabel}`,
    `ISP: ${ispLabel} (${asnLabel})`,
    `Timezone: ${tzLabel}`,
    `Checked: ${data.meta.generated_at}`,
  ].join('\n');
}
