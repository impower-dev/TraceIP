import fs from 'node:fs';
import path from 'node:path';
import express, { type Express, type Request, type Response } from 'express';
import type { ApiErrorResponse, IpLookupResponse } from '../src/shared/ipTypes.ts';
import {
  lookupGeoAndAsn,
  lookupPublicEgressIp,
  resolveReverseHostname,
  type GeoAsnResult,
} from './geoLookup.ts';
import {
  getIpVersion,
  isPrivateOrReservedIp,
  maskIpForPrivacy,
  normalizeIp,
  resolveClientIp,
} from './ipUtils.ts';
import { SlidingWindowRateLimiter } from './rateLimiter.ts';

export interface AppDependencies {
  lookupGeo?: (ip: string) => Promise<GeoAsnResult>;
  lookupEgress?: () => Promise<string | null>;
  lookupHostname?: (ip: string) => Promise<string | null>;
  rateLimiter?: SlidingWindowRateLimiter;
  trustedHops?: number;
  standaloneHtmlPath?: string;
}

export function createTraceIpApp(deps: AppDependencies = {}): Express {
  const app = express();
  const lookupGeo = deps.lookupGeo ?? lookupGeoAndAsn;
  const lookupEgress = deps.lookupEgress ?? lookupPublicEgressIp;
  const lookupHostname = deps.lookupHostname ?? resolveReverseHostname;
  const rateLimiter = deps.rateLimiter ?? new SlidingWindowRateLimiter(120, 60_000);
  const trustedHops = deps.trustedHops ?? 1;
  const standaloneHtmlPath =
    deps.standaloneHtmlPath ??
    path.resolve(process.cwd(), 'public', 'traceip-standalone.html');

  app.disable('x-powered-by');

  // Security headers across all responses
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader(
      'Permissions-Policy',
      'camera=(), microphone=(), geolocation=(), interest-cohort=()',
    );
    next();
  });

  // Rate limit API endpoints
  app.use('/api/', (req, res, next) => {
    const resolved = resolveClientIp(req.headers, req.socket.remoteAddress, trustedHops);
    const key = resolved.ip ? maskIpForPrivacy(resolved.ip) : 'local';
    const limitResult = rateLimiter.check(key);

    res.setHeader('X-RateLimit-Limit', String(limitResult.limit));
    res.setHeader('X-RateLimit-Remaining', String(limitResult.remaining));

    if (!limitResult.allowed) {
      res.setHeader('Retry-After', String(limitResult.retryAfterSeconds));
      res.setHeader('Cache-Control', 'private, no-store');
      const errBody: ApiErrorResponse = {
        error: {
          code: 'RATE_LIMITED',
          message: 'Too many IP lookup requests. Please wait a moment and retry.',
        },
      };
      res.status(429).json(errBody);
      return;
    }

    next();
  });

  app.get('/api/ip', async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');

    const resolved = resolveClientIp(req.headers, req.socket.remoteAddress, trustedHops);
    const includeHostname = req.query.include_hostname === '1';

    if (!resolved.ip) {
      const errBody: ApiErrorResponse = {
        error: {
          code: 'IP_UNAVAILABLE',
          message: 'We could not determine a public IP address for this request.',
        },
      };
      res.status(400).json(errBody);
      return;
    }

    if (resolved.isPrivateOrLocal) {
      const payload: IpLookupResponse = {
        ip: null,
        version: null,
        isPrivateOrLocal: true,
        observedIp: resolved.ip,
        secondary: null,
        location: null,
        network: null,
        meta: {
          generated_at: new Date().toISOString(),
          data_source: 'server-direct',
          resolution_mode: 'server',
          hostname: null,
        },
      };
      res.status(200).json(payload);
      return;
    }

    const [geo, hostname] = await Promise.all([
      lookupGeo(resolved.ip),
      includeHostname ? lookupHostname(resolved.ip) : Promise.resolve(null),
    ]);

    const payload: IpLookupResponse = {
      ip: resolved.ip,
      version: resolved.version,
      isPrivateOrLocal: false,
      secondary: null,
      location: geo.location,
      network: geo.network,
      meta: {
        generated_at: new Date().toISOString(),
        data_source: geo.dataSource,
        resolution_mode: 'server',
        ...(includeHostname ? { hostname } : {}),
      },
    };

    res.status(200).json(payload);
  });

  // Explicit user-triggered fallback when visiting from localhost / private network
  app.get('/api/egress', async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');

    const includeHostname = req.query.include_hostname === '1';
    const rawEgress = await lookupEgress();
    const egressIp = normalizeIp(rawEgress);

    if (!egressIp || isPrivateOrReservedIp(egressIp)) {
      const errBody: ApiErrorResponse = {
        error: {
          code: 'EGRESS_UNAVAILABLE',
          message: 'Public egress address could not be resolved right now.',
        },
      };
      res.status(502).json(errBody);
      return;
    }

    const [geo, hostname] = await Promise.all([
      lookupGeo(egressIp),
      includeHostname ? lookupHostname(egressIp) : Promise.resolve(null),
    ]);

    const payload: IpLookupResponse = {
      ip: egressIp,
      version: getIpVersion(egressIp),
      isPrivateOrLocal: false,
      secondary: null,
      location: geo.location,
      network: geo.network,
      meta: {
        generated_at: new Date().toISOString(),
        data_source: geo.dataSource,
        resolution_mode: 'server',
        ...(includeHostname ? { hostname } : {}),
      },
    };

    res.status(200).json(payload);
  });

  // Dual-stack probe endpoints
  app.get('/api/probe/:family', (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');

    const family = req.params.family;
    if (family !== 'v4' && family !== 'v6') {
      res.status(404).json({
        error: { code: 'INVALID_FAMILY', message: 'Supported families: v4, v6.' },
      });
      return;
    }

    const resolved = resolveClientIp(req.headers, req.socket.remoteAddress, trustedHops);
    const expectedVersion = family === 'v4' ? 4 : 6;

    if (!resolved.ip || resolved.isPrivateOrLocal || resolved.version !== expectedVersion) {
      res.status(200).json({
        ip: null,
        version: expectedVersion,
        available: false,
      });
      return;
    }

    res.status(200).json({
      ip: resolved.ip,
      version: expectedVersion,
      available: true,
    });
  });

  // Serve standalone single-file HTML export for direct download or inspection
  app.get('/traceip-standalone.html', (req: Request, res: Response) => {
    if (!fs.existsSync(standaloneHtmlPath)) {
      res.status(404).type('text/plain').send('Standalone HTML export not yet built.');
      return;
    }
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache');
    if (req.query.download === '1') {
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="traceip-standalone.html"',
      );
    }
    res.sendFile(standaloneHtmlPath);
  });

  return app;
}
