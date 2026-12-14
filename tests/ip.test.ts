import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { createTraceIpApp } from '../server/app.ts';
import {
  isPrivateOrReservedIp,
  maskIpForPrivacy,
  normalizeIp,
  resolveClientIp,
} from '../server/ipUtils.ts';
import { SlidingWindowRateLimiter } from '../server/rateLimiter.ts';
import {
  formatCopyPayload,
  type IpLookupResponse,
} from '../src/shared/ipTypes.ts';

test('normalizeIp handles IPv4, IPv4-mapped IPv6, brackets, ports, and zones', () => {
  assert.equal(normalizeIp(' 203.0.113.42 '), '203.0.113.42');
  assert.equal(normalizeIp('203.0.113.42:54321'), '203.0.113.42');
  assert.equal(normalizeIp('::ffff:203.0.113.42'), '203.0.113.42');
  assert.equal(normalizeIp('[2001:db8::1]:443'), '2001:db8::1');
  assert.equal(normalizeIp('fe80::1%eth0'), 'fe80::1');
  assert.equal(normalizeIp('not-an-ip'), null);
  assert.equal(normalizeIp(''), null);
});

test('isPrivateOrReservedIp accurately distinguishes private/reserved vs public IPs', () => {
  assert.equal(isPrivateOrReservedIp('127.0.0.1'), true);
  assert.equal(isPrivateOrReservedIp('10.24.1.5'), true);
  assert.equal(isPrivateOrReservedIp('172.16.0.1'), true);
  assert.equal(isPrivateOrReservedIp('172.31.255.254'), true);
  assert.equal(isPrivateOrReservedIp('192.168.1.1'), true);
  assert.equal(isPrivateOrReservedIp('100.64.0.1'), true); // CGNAT
  assert.equal(isPrivateOrReservedIp('169.254.169.254'), true); // Link-local
  assert.equal(isPrivateOrReservedIp('::1'), true);
  assert.equal(isPrivateOrReservedIp('fc00::1'), true);
  assert.equal(isPrivateOrReservedIp('fe80::1'), true);

  assert.equal(isPrivateOrReservedIp('8.8.8.8'), false);
  assert.equal(isPrivateOrReservedIp('1.1.1.1'), false);
  assert.equal(isPrivateOrReservedIp('172.32.0.1'), false);
  assert.equal(isPrivateOrReservedIp('2606:4700:4700::1111'), false);
});

test('resolveClientIp prevents naive X-Forwarded-For left-spoofing', () => {
  const spoofedHeaders = {
    'x-forwarded-for': '9.9.9.9, 198.51.100.44',
  };
  const resolved = resolveClientIp(spoofedHeaders, '127.0.0.1', 1);
  assert.equal(resolved.ip, '198.51.100.44');
  assert.equal(resolved.version, 4);
  assert.equal(resolved.isPrivateOrLocal, false);
  assert.equal(resolved.source, 'forwarded-chain');

  const cfResolved = resolveClientIp(
    {
      'cf-connecting-ip': '2001:4860:4860::8888',
      'x-forwarded-for': '9.9.9.9',
    },
    '127.0.0.1',
  );
  assert.equal(cfResolved.ip, '2001:4860:4860::8888');
  assert.equal(cfResolved.version, 6);
  assert.equal(cfResolved.source, 'trusted-header');
});

test('maskIpForPrivacy masks IPv4 /24 and IPv6 /48', () => {
  assert.equal(maskIpForPrivacy('203.0.113.42'), '203.0.113.0');
  assert.equal(
    maskIpForPrivacy('2001:db8:85a3::8a2e:370:7334'),
    '2001:db8:85a3::/48',
  );
});

test('formatCopyPayload formats IP, JSON, and Summary outputs cleanly', () => {
  const sample: IpLookupResponse = {
    ip: '1.1.1.1',
    version: 4,
    isPrivateOrLocal: false,
    location: {
      city: 'Sydney',
      region: 'New South Wales',
      country: 'Australia',
      country_code: 'AU',
      timezone: 'Australia/Sydney',
      latitude: -33.8688,
      longitude: 151.2093,
      accuracy_radius_km: 25,
    },
    network: {
      isp: 'Cloudflare, Inc.',
      organization: 'APNIC and Cloudflare DNS Resolver project',
      asn: 13335,
    },
    meta: {
      generated_at: '2026-12-14T12:00:00Z',
      data_source: 'test-stub',
      resolution_mode: 'server',
    },
  };

  assert.equal(formatCopyPayload(sample, 'ip'), '1.1.1.1');

  const parsedJson = JSON.parse(formatCopyPayload(sample, 'json')) as Record<
    string,
    unknown
  >;
  assert.equal(parsedJson.ip, '1.1.1.1');
  assert.equal(parsedJson.version, 4);

  const summary = formatCopyPayload(sample, 'summary');
  assert.match(summary, /IP: 1\.1\.1\.1 \(IPv4\)/);
  assert.match(summary, /Location: Sydney, New South Wales, Australia/);
  assert.match(summary, /ISP: Cloudflare, Inc\. \(AS13335\)/);
  assert.match(summary, /Timezone: Australia\/Sydney/);
});

test('Express API serves /api/ip, /api/probe, rate limits, security headers, and standalone HTML', async () => {
  const tmpHtml = path.join(os.tmpdir(), `traceip-test-${Date.now()}.html`);
  fs.writeFileSync(tmpHtml, '<!doctype html><html><body>TraceIP</body></html>');

  const app = createTraceIpApp({
    lookupGeo: async (ip) => ({
      location: {
        city: 'Amsterdam',
        region: 'North Holland',
        country: 'Netherlands',
        country_code: 'NL',
        timezone: 'Europe/Amsterdam',
        latitude: 52.3676,
        longitude: 4.9041,
        accuracy_radius_km: 25,
      },
      network: {
        isp: `Stub ISP for ${ip}`,
        organization: 'Stub Org',
        asn: 64500,
      },
      dataSource: 'test-geo',
    }),
    lookupHostname: async () => 'edge.example.net',
    rateLimiter: new SlidingWindowRateLimiter(3, 60_000),
    standaloneHtmlPath: tmpHtml,
  });

  const server = app.listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const address = server.address();
  assert(address && typeof address === 'object');
  const baseUrl = `http://127.0.0.1:${address.port}`;

  try {
    // 1. Public IP via forwarded header
    const res1 = await fetch(`${baseUrl}/api/ip?include_hostname=1`, {
      headers: { 'x-forwarded-for': '8.8.4.4' },
    });
    assert.equal(res1.status, 200);
    assert.equal(res1.headers.get('cache-control'), 'private, no-store');
    assert.equal(res1.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(res1.headers.get('referrer-policy'), 'no-referrer');
    const body1 = (await res1.json()) as IpLookupResponse;
    assert.equal(body1.ip, '8.8.4.4');
    assert.equal(body1.version, 4);
    assert.equal(body1.isPrivateOrLocal, false);
    assert.equal(body1.location?.city, 'Amsterdam');
    assert.equal(body1.meta.hostname, 'edge.example.net');

    // 2. Private IP detection (localhost socket without public header)
    const res2 = await fetch(`${baseUrl}/api/ip`);
    assert.equal(res2.status, 200);
    const body2 = (await res2.json()) as IpLookupResponse;
    assert.equal(body2.ip, null);
    assert.equal(body2.isPrivateOrLocal, true);
    assert.equal(body2.observedIp, '127.0.0.1');

    // 3. Probe endpoint
    const probeRes = await fetch(`${baseUrl}/api/probe/v6`, {
      headers: { 'x-forwarded-for': '8.8.4.4' },
    });
    assert.equal(probeRes.status, 200);
    const probeBody = (await probeRes.json()) as { available: boolean; version: number };
    assert.equal(probeBody.available, false);
    assert.equal(probeBody.version, 6);

    // 4. 3rd request from 8.8.4.0/24 is still allowed; 4th triggers 429
    const res3 = await fetch(`${baseUrl}/api/ip`, {
      headers: { 'x-forwarded-for': '8.8.4.5' },
    });
    assert.equal(res3.status, 200);

    const res4 = await fetch(`${baseUrl}/api/ip`, {
      headers: { 'x-forwarded-for': '8.8.4.6' },
    });
    assert.equal(res4.status, 429);
    assert(Number(res4.headers.get('retry-after')) >= 1);

    // 5. Standalone HTML download route
    const dlRes = await fetch(`${baseUrl}/traceip-standalone.html?download=1`);
    assert.equal(dlRes.status, 200);
    assert.match(dlRes.headers.get('content-disposition') || '', /traceip-standalone\.html/);
    assert.match(await dlRes.text(), /TraceIP/);
  } finally {
    server.close();
    fs.rmSync(tmpHtml, { force: true });
  }
});
