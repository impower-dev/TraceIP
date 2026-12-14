import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronDown,
  Copy,
  Download,
  Globe,
  RefreshCw,
  WifiOff,
} from 'lucide-react';
import { EarthSphere } from './components/EarthSphere';
import {
  formatAsnLabel,
  formatCompactLocation,
  formatCopyPayload,
  formatIspLabel,
  formatLocationLabel,
  type CopyFormat,
  type IpLookupResponse,
  type SecondaryIpInfo,
} from './shared/ipTypes';

const COPY_FORMATS: ReadonlyArray<{ id: CopyFormat; label: string }> = [
  { id: 'ip', label: 'IP' },
  { id: 'json', label: 'JSON' },
  { id: 'summary', label: 'Summary' },
];

function isStandaloneFileContext(): boolean {
  return (
    typeof window !== 'undefined' && window.location.protocol === 'file:'
  );
}

async function fetchClientEgressFallback(): Promise<IpLookupResponse> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    const res = await fetch('https://ipwho.is/', {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      throw new Error(`Upstream HTTP ${res.status}`);
    }
    const raw = (await res.json()) as Record<string, unknown>;
    if (!raw || raw.success === false || typeof raw.ip !== 'string') {
      throw new Error('Could not resolve public egress IP');
    }
    const conn = (raw.connection as Record<string, unknown> | undefined) ?? {};
    const tz = (raw.timezone as Record<string, unknown> | undefined) ?? {};

    return {
      ip: raw.ip,
      version: raw.ip.includes(':') ? 6 : 4,
      isPrivateOrLocal: false,
      secondary: null,
      location: {
        city: typeof raw.city === 'string' && raw.city ? raw.city : null,
        region: typeof raw.region === 'string' && raw.region ? raw.region : null,
        country: typeof raw.country === 'string' && raw.country ? raw.country : null,
        country_code:
          typeof raw.country_code === 'string' && raw.country_code
            ? raw.country_code
            : null,
        timezone: typeof tz.id === 'string' && tz.id ? tz.id : null,
        latitude: typeof raw.latitude === 'number' ? raw.latitude : null,
        longitude: typeof raw.longitude === 'number' ? raw.longitude : null,
        accuracy_radius_km: typeof raw.latitude === 'number' ? 25 : null,
      },
      network: {
        isp: typeof conn.isp === 'string' && conn.isp ? conn.isp : null,
        organization:
          typeof conn.org === 'string' && conn.org
            ? conn.org
            : typeof conn.isp === 'string' && conn.isp
              ? conn.isp
              : null,
        asn:
          typeof conn.asn === 'number' && Number.isInteger(conn.asn)
            ? conn.asn
            : null,
      },
      meta: {
        generated_at: new Date().toISOString(),
        data_source: 'ipwhois-client-egress',
        resolution_mode: 'client-egress',
      },
    };
  } finally {
    clearTimeout(timer);
  }
}

export default function App() {
  const [data, setData] = useState<IpLookupResponse | null>(null);
  const [initialLoading, setInitialLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [egressLoading, setEgressLoading] = useState(false);
  const [isOffline, setIsOffline] = useState(
    typeof navigator !== 'undefined' ? !navigator.onLine : false,
  );

  const [copyFormat, setCopyFormat] = useState<CopyFormat>('ip');
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'fallback'>('idle');
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [secondaryInfo, setSecondaryInfo] = useState<SecondaryIpInfo | null>(null);

  const ipElementRef = useRef<HTMLDivElement | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const standaloneMode = isStandaloneFileContext();

  const probeSecondaryFamily = useCallback(
    async (primaryVersion: 4 | 6 | null) => {
      if (!primaryVersion || standaloneMode) return;
      const targetFamily = primaryVersion === 4 ? 'v6' : 'v4';
      const targetVersion = targetFamily === 'v4' ? 4 : 6;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 1500);
      try {
        const res = await fetch(`/api/probe/${targetFamily}`, {
          cache: 'no-store',
          credentials: 'omit',
          signal: controller.signal,
        });
        if (!res.ok) {
          setSecondaryInfo({
            ip: null,
            version: targetVersion,
            status: 'check_unavailable',
          });
          return;
        }
        const json = (await res.json()) as {
          ip: string | null;
          version: 4 | 6;
          available: boolean;
        };
        if (json.available && json.ip) {
          setSecondaryInfo({
            ip: json.ip,
            version: json.version,
            status: 'available',
          });
        } else {
          setSecondaryInfo({
            ip: null,
            version: targetVersion,
            status: 'unavailable_network',
          });
        }
      } catch {
        setSecondaryInfo({
          ip: null,
          version: targetVersion,
          status: 'check_unavailable',
        });
      } finally {
        clearTimeout(timer);
      }
    },
    [standaloneMode],
  );

  const loadIp = useCallback(
    async (options: { isRefresh?: boolean; includeHostname?: boolean } = {}) => {
      const { isRefresh = false, includeHostname = detailsOpen } = options;

      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setIsOffline(true);
        setErrorMessage('You are offline. Showing the last address detected in this tab.');
        setInitialLoading(false);
        setRefreshing(false);
        return;
      }

      if (isRefresh) {
        setRefreshing(true);
      }
      setErrorMessage(null);

      try {
        if (standaloneMode) {
          const fallbackData = await fetchClientEgressFallback();
          setData(fallbackData);
          setSecondaryInfo(null);
          return;
        }

        const qs = includeHostname ? '?include_hostname=1' : '';
        const res = await fetch(`/api/ip${qs}`, {
          cache: 'no-store',
          headers: { Accept: 'application/json' },
        });

        const contentType = res.headers.get('content-type') || '';
        if (res.status === 404 || !contentType.includes('application/json')) {
          const fallbackData = await fetchClientEgressFallback();
          setData(fallbackData);
          setSecondaryInfo(null);
          return;
        }

        if (!res.ok) {
          const errJson = (await res.json().catch(() => null)) as {
            error?: { message?: string };
          } | null;
          throw new Error(
            errJson?.error?.message || `Unable to refresh IP (HTTP ${res.status}).`,
          );
        }

        const payload = (await res.json()) as IpLookupResponse;
        setData(payload);

        if (payload.ip && !payload.isPrivateOrLocal && payload.version) {
          void probeSecondaryFamily(payload.version);
        } else {
          setSecondaryInfo(null);
        }
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'We could not refresh your IP right now.';
        setErrorMessage(message);
      } finally {
        setInitialLoading(false);
        setRefreshing(false);
      }
    },
    [detailsOpen, probeSecondaryFamily, standaloneMode],
  );

  const handleResolvePublicEgress = async () => {
    setEgressLoading(true);
    setErrorMessage(null);
    try {
      if (standaloneMode) {
        const result = await fetchClientEgressFallback();
        setData(result);
        return;
      }
      const res = await fetch('/api/egress', {
        cache: 'no-store',
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) {
        const errJson = (await res.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        throw new Error(
          errJson?.error?.message || 'Public egress lookup unavailable.',
        );
      }
      const payload = (await res.json()) as IpLookupResponse;
      setData(payload);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Could not resolve public egress IP.',
      );
    } finally {
      setEgressLoading(false);
    }
  };

  useEffect(() => {
    void loadIp();
  }, [loadIp]);

  useEffect(() => {
    const onOnline = () => {
      setIsOffline(false);
      void loadIp({ isRefresh: true });
    };
    const onOffline = () => {
      setIsOffline(true);
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, [loadIp]);

  const handleCopy = async () => {
    if (!data || !data.ip) return;
    const textToCopy = formatCopyPayload(data, copyFormat);

    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }

    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('Clipboard API unavailable');
      }
      await navigator.clipboard.writeText(textToCopy);
      setCopyState('copied');
      copyTimerRef.current = window.setTimeout(() => setCopyState('idle'), 2000);
    } catch {
      // Fallback: select the IP element so the user can press Ctrl/Cmd+C
      if (ipElementRef.current) {
        const selection = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(ipElementRef.current);
        selection?.removeAllRanges();
        selection?.addRange(range);
      }
      setCopyState('fallback');
      copyTimerRef.current = window.setTimeout(() => setCopyState('idle'), 3500);
    }
  };

  const handleToggleDetails = () => {
    const nextOpen = !detailsOpen;
    setDetailsOpen(nextOpen);
    if (nextOpen && data?.ip && !data.meta.hostname && !standaloneMode) {
      void loadIp({ isRefresh: true, includeHostname: true });
    }
  };

  const handleStandaloneDownload = () => {
    if (!standaloneMode) return;
    // When already inside the standalone HTML file, trigger a clean self-save download
    const docHtml = `<!doctype html>\n${document.documentElement.outerHTML}`;
    const blob = new Blob([docHtml], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'traceip-standalone.html';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const hasPublicIp = Boolean(data?.ip && !data.isPrivateOrLocal);
  const ispLabel = formatIspLabel(data?.network ?? null);
  const compactLocation = formatCompactLocation(data?.location ?? null);

  return (
    <div className="min-h-screen bg-[#080B10] text-[#F2F6F9]">
      <div className="mx-auto flex min-h-screen w-full max-w-[1040px] flex-col px-4 py-6 sm:px-6 lg:px-8">
        {/* Header: Wordmark only (zero nav bloat, zero theme toggle, zero pill badges) */}
        <header className="flex items-center justify-between pb-8 sm:pb-10">
          <a
            href="/"
            className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 font-[family-name:var(--font-display)] text-lg font-semibold tracking-tight text-[#F2F6F9] hover:text-[#7DD3FC] transition-colors duration-150"
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
              className="text-[#7DD3FC]"
            >
              <circle cx="12" cy="12" r="9.25" stroke="currentColor" strokeWidth="1.6" />
              <ellipse cx="12" cy="12" rx="4.2" ry="9.25" stroke="currentColor" strokeWidth="1.2" opacity="0.7" />
              <line x1="2.75" y1="12" x2="21.25" y2="12" stroke="currentColor" strokeWidth="1.2" opacity="0.7" />
              <circle cx="15.2" cy="9.2" r="2" fill="currentColor" />
            </svg>
            <span>TraceIP</span>
          </a>
        </header>

        <main className="flex-1 space-y-8 sm:space-y-10">
          {/* Offline / Error Banner */}
          {isOffline && (
            <div
              role="status"
              className="flex items-center justify-between gap-3 rounded-xl border border-[#FBBF24]/30 bg-[#10161E] px-4 py-3 text-sm text-[#FBBF24]"
            >
              <div className="flex items-center gap-2.5">
                <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  You’re offline. Showing the last address detected in this tab, if any.
                </span>
              </div>
            </div>
          )}

          {errorMessage && !isOffline && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#F87171]/35 bg-[#10161E] px-4 py-3 text-sm text-[#F87171]"
            >
              <div className="flex items-center gap-2.5">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{errorMessage}</span>
              </div>
              <button
                type="button"
                onClick={() => void loadIp({ isRefresh: true })}
                className="min-h-[36px] shrink-0 whitespace-nowrap rounded-lg border border-[#24313D] bg-[#151D27] px-3 py-1.5 text-xs font-medium text-[#F2F6F9] hover:border-[#7DD3FC]/50"
              >
                Retry
              </button>
            </div>
          )}

          {/* Answer Hero */}
          <section aria-labelledby="hero-heading" className="space-y-5">
            <h1
              id="hero-heading"
              className="font-[family-name:var(--font-display)] text-sm font-medium tracking-wide text-[#9AA8B6]"
              style={{ textWrap: 'balance' }}
            >
              What is my IP address?
            </h1>

            {initialLoading ? (
              <div className="space-y-4 py-2" aria-busy="true" aria-label="Detecting IP address">
                <div className="h-14 w-72 max-w-full animate-pulse rounded-xl bg-[#151D27] sm:h-16 sm:w-96" />
                <div className="h-5 w-60 animate-pulse rounded-lg bg-[#10161E]" />
              </div>
            ) : data?.isPrivateOrLocal && !data.ip ? (
              <div className="rounded-2xl border border-[#24313D] bg-[#10161E] p-6 space-y-4">
                <div className="space-y-1.5">
                  <p className="font-[family-name:var(--font-display)] text-xl font-semibold text-[#F2F6F9]">
                    Local or private network detected
                  </p>
                  <p className="max-w-2xl text-sm leading-relaxed text-[#9AA8B6]">
                    This request arrived from{' '}
                    <span className="font-mono text-[#F2F6F9]">
                      {data.observedIp || 'a private address'}
                    </span>
                    , which happens on local development servers or behind internal proxies. We never display a private address as your public IP.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => void handleResolvePublicEgress()}
                    disabled={egressLoading}
                    className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-xl bg-[#7DD3FC] px-4 py-2 text-sm font-semibold text-[#080B10] transition-opacity duration-150 hover:opacity-90 disabled:opacity-60"
                  >
                    <Globe className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {egressLoading ? 'Resolving egress…' : 'Resolve Public Egress'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void loadIp({ isRefresh: true })}
                    disabled={refreshing}
                    className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-xl border border-[#24313D] bg-[#151D27] px-4 py-2 text-sm font-medium text-[#F2F6F9] transition-colors duration-150 hover:border-[#7DD3FC]/50"
                  >
                    <RefreshCw
                      className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`}
                      aria-hidden="true"
                    />
                    <span>Refresh</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
                  <div className="min-w-0 flex-1 space-y-2.5">
                    <div
                      ref={ipElementRef}
                      tabIndex={0}
                      aria-label="Your public IP address"
                      className="font-mono font-semibold tracking-tight text-[#F2F6F9] tabular-nums select-all"
                      style={{
                        fontSize: 'clamp(2.15rem, 6.2vw, 4.25rem)',
                        lineHeight: 1.08,
                        overflowWrap: 'anywhere',
                      }}
                    >
                      {data?.ip || 'Unavailable'}
                    </div>

                    {/* Unboxed metadata line (zero pill boxes, zero decorative dots) */}
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-[#9AA8B6]">
                      <span className="inline-flex items-center gap-1.5 text-[#4ADE80]">
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{data?.version ? `IPv${data.version}` : 'Detected'}</span>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {ispLabel !== 'Unavailable'
                          ? `Detected via ${ispLabel}`
                          : 'Public network'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{compactLocation}</span>
                    </div>

                    {/* Dual-stack secondary line */}
                    {secondaryInfo && (
                      <div className="text-xs text-[#9AA8B6] font-mono tabular-nums">
                        {secondaryInfo.status === 'available' && secondaryInfo.ip
                          ? `IPv${secondaryInfo.version}: ${secondaryInfo.ip}`
                          : secondaryInfo.status === 'unavailable_network'
                            ? `IPv${secondaryInfo.version}: Not available on this network`
                            : `IPv${secondaryInfo.version}: Check unavailable`}
                      </div>
                    )}
                  </div>

                  {/* Format selector + primary Copy CTA + Refresh */}
                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <div
                      role="group"
                      aria-label="Copy format"
                      className="inline-flex items-center rounded-xl border border-[#24313D] bg-[#10161E] p-1"
                    >
                      {COPY_FORMATS.map((fmt) => {
                        const active = copyFormat === fmt.id;
                        return (
                          <button
                            key={fmt.id}
                            type="button"
                            onClick={() => setCopyFormat(fmt.id)}
                            aria-pressed={active}
                            className={`min-h-[36px] whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors duration-150 ${
                              active
                                ? 'bg-[#151D27] text-[#7DD3FC]'
                                : 'text-[#9AA8B6] hover:text-[#F2F6F9]'
                            }`}
                          >
                            {fmt.label}
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleCopy()}
                      disabled={!hasPublicIp}
                      className="inline-flex min-h-[44px] min-w-[104px] items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#7DD3FC] px-4 py-2 text-sm font-semibold text-[#080B10] transition-opacity duration-150 hover:opacity-90 disabled:opacity-50"
                    >
                      {copyState === 'copied' ? (
                        <>
                          <Check className="h-4 w-4" aria-hidden="true" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-4 w-4" aria-hidden="true" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => void loadIp({ isRefresh: true })}
                      disabled={refreshing}
                      aria-label="Refresh IP address"
                      title="Refresh IP address"
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[#24313D] bg-[#10161E] text-[#F2F6F9] transition-colors duration-150 hover:border-[#7DD3FC]/50 hover:bg-[#151D27] disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                </div>

                {/* Screen-reader live region & manual copy fallback */}
                <div aria-live="polite" className="min-h-[20px] text-xs text-[#7DD3FC]">
                  {copyState === 'copied' &&
                    `Copied ${copyFormat.toUpperCase()} payload to clipboard.`}
                  {copyState === 'fallback' &&
                    'Clipboard permission denied — press Ctrl/Cmd+C to copy the selected address.'}
                </div>
              </div>
            )}
          </section>

          {/* 4-Field Core Details + Transparent Earth Sphere */}
          <section
            aria-label="Network details and approximate region"
            className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12"
          >
            {/* Left: 4-Field Details Card + Technical Disclosure */}
            <div className="flex flex-col justify-between rounded-2xl border border-[#24313D] bg-[#10161E] p-5 sm:p-6 lg:col-span-7">
              <dl className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2">
                <div className="space-y-1">
                  <dt className="text-xs font-medium text-[#9AA8B6]">Location</dt>
                  <dd className="text-base font-medium text-[#F2F6F9]">
                    {formatLocationLabel(data?.location ?? null)}
                  </dd>
                </div>

                <div className="space-y-1">
                  <dt className="text-xs font-medium text-[#9AA8B6]">
                    ISP / Organization
                  </dt>
                  <dd className="text-base font-medium text-[#F2F6F9]">
                    {formatIspLabel(data?.network ?? null)}
                  </dd>
                </div>

                <div className="space-y-1">
                  <dt className="text-xs font-medium text-[#9AA8B6]">ASN</dt>
                  <dd className="font-mono text-base font-medium tabular-nums text-[#F2F6F9]">
                    {formatAsnLabel(data?.network ?? null)}
                  </dd>
                </div>

                <div className="space-y-1">
                  <dt className="text-xs font-medium text-[#9AA8B6]">Time zone</dt>
                  <dd className="font-mono text-base font-medium tabular-nums text-[#F2F6F9]">
                    {data?.location?.timezone || 'Unavailable'}
                  </dd>
                </div>
              </dl>

              <div className="mt-6 border-t border-[#24313D] pt-4">
                <button
                  type="button"
                  onClick={handleToggleDetails}
                  aria-expanded={detailsOpen}
                  className="inline-flex min-h-[40px] items-center gap-2 text-xs font-medium text-[#9AA8B6] transition-colors duration-150 hover:text-[#F2F6F9]"
                >
                  <span>Technical details</span>
                  <ChevronDown
                    className={`h-4 w-4 transition-transform duration-150 ${
                      detailsOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {detailsOpen && (
                  <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-3 border-t border-[#24313D]/70 pt-4 text-xs sm:grid-cols-2">
                    <div>
                      <dt className="text-[#9AA8B6]">IP Version</dt>
                      <dd className="mt-0.5 font-mono text-[#F2F6F9]">
                        {data?.version ? `IPv${data.version}` : 'Unavailable'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#9AA8B6]">Approximate Coordinates</dt>
                      <dd className="mt-0.5 font-mono tabular-nums text-[#F2F6F9]">
                        {data?.location?.latitude !== null &&
                        data?.location?.latitude !== undefined &&
                        data?.location?.longitude !== null &&
                        data?.location?.longitude !== undefined
                          ? `${data.location.latitude.toFixed(4)}, ${data.location.longitude.toFixed(4)}`
                          : 'Unavailable'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#9AA8B6]">Accuracy Radius</dt>
                      <dd className="mt-0.5 font-mono tabular-nums text-[#F2F6F9]">
                        {data?.location?.accuracy_radius_km
                          ? `~${data.location.accuracy_radius_km} km (city/network entry)`
                          : 'Unavailable'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#9AA8B6]">Reverse Hostname</dt>
                      <dd className="mt-0.5 font-mono text-[#F2F6F9] break-all">
                        {data?.meta.hostname || 'Unavailable'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#9AA8B6]">Data Source</dt>
                      <dd className="mt-0.5 font-mono text-[#F2F6F9]">
                        {data?.meta.data_source || 'Unavailable'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#9AA8B6]">Checked At (UTC)</dt>
                      <dd className="mt-0.5 font-mono tabular-nums text-[#F2F6F9]">
                        {data?.meta.generated_at || 'Unavailable'}
                      </dd>
                    </div>
                  </dl>
                )}
              </div>
            </div>

            {/* Right: Transparent Earth Sphere */}
            <div className="lg:col-span-5">
              <EarthSphere
                latitude={data?.location?.latitude ?? null}
                longitude={data?.location?.longitude ?? null}
                locationLabel={compactLocation}
                accuracyRadiusKm={data?.location?.accuracy_radius_km ?? null}
              />
            </div>
          </section>

          {/* Concise Explainer FAQ */}
          <section aria-labelledby="faq-heading" className="space-y-3 pt-2">
            <h2
              id="faq-heading"
              className="font-[family-name:var(--font-display)] text-sm font-semibold text-[#F2F6F9]"
            >
              Common questions
            </h2>

            <div className="divide-y divide-[#24313D] rounded-2xl border border-[#24313D] bg-[#10161E]">
              <details className="group px-5 py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium text-[#F2F6F9]">
                  <span>What is a public IP address?</span>
                  <ChevronDown
                    className="h-4 w-4 shrink-0 text-[#9AA8B6] transition-transform duration-150 group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <p className="mt-2.5 text-sm leading-relaxed text-[#9AA8B6]">
                  It is the network address websites and online services see when your connection reaches them. It is assigned by your Internet Service Provider, mobile carrier, or VPN gateway rather than your individual device.
                </p>
              </details>

              <details className="group px-5 py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium text-[#F2F6F9]">
                  <span>Why does my IP change?</span>
                  <ChevronDown
                    className="h-4 w-4 shrink-0 text-[#9AA8B6] transition-transform duration-150 group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <p className="mt-2.5 text-sm leading-relaxed text-[#9AA8B6]">
                  Most residential and mobile ISPs assign dynamic addresses that rotate periodically, or whenever you switch Wi-Fi/cellular networks, restart a router, or connect to a VPN exit server.
                </p>
              </details>

              <details className="group px-5 py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium text-[#F2F6F9]">
                  <span>What can a website learn from my IP?</span>
                  <ChevronDown
                    className="h-4 w-4 shrink-0 text-[#9AA8B6] transition-transform duration-150 group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <p className="mt-2.5 text-sm leading-relaxed text-[#9AA8B6]">
                  Typically your approximate city or region, country, ISP, and network ASN. IP geolocation points to your network entry point—not your street address, name, or personal identity.
                </p>
              </details>

              <details className="group px-5 py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium text-[#F2F6F9]">
                  <span>What is the difference between IPv4 and IPv6?</span>
                  <ChevronDown
                    className="h-4 w-4 shrink-0 text-[#9AA8B6] transition-transform duration-150 group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <p className="mt-2.5 text-sm leading-relaxed text-[#9AA8B6]">
                  IPv4 uses 32-bit dotted addresses (such as 203.0.113.42), while IPv6 uses 128-bit hexadecimal addresses (such as 2001:db8::1). Many modern networks support both, though some connections route only IPv4.
                </p>
              </details>
            </div>
          </section>
        </main>

        {/* Footer */}
        <footer className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-[#24313D] pt-6 text-xs text-[#9AA8B6]">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span>No account. No ads. No raw IP analytics.</span>
            <span aria-hidden="true">·</span>
            <span>Approximate city-level geo</span>
          </div>

          {standaloneMode ? (
            <button
              type="button"
              onClick={handleStandaloneDownload}
              className="inline-flex items-center gap-1.5 font-medium text-[#7DD3FC] hover:underline"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Save Standalone HTML</span>
            </button>
          ) : (
            <a
              href="/traceip-standalone.html?download=1"
              className="inline-flex items-center gap-1.5 font-medium text-[#7DD3FC] hover:underline"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Download Standalone HTML</span>
            </a>
          )}
        </footer>
      </div>
    </div>
  );
}
