# TraceIP

**TraceIP** is a fast, dark-only public IP lookup web application and standalone single-file HTML utility. It displays the public IPv4/IPv6 address websites see immediately upon load, pairs it with one-click multi-format copy (`IP`, `JSON`, `Summary`), and plots the approximate network egress region on an interactive **transparent Earth sphere**—with zero ads, zero accounts, zero radar animations, and zero external map tiles.

---

## Reference Observations & PRD Evolution

TraceIP was designed after reviewing two established IP lookup utilities—**CheckMyIP** (`https://checkmyip.com/ip-lookup`) and **IP-API** (`https://ip-api.com`)—and refining the original draft PRD into [`PRD_v2.md`](./PRD_v2.md).

### Observed References

| Reference | What It Does Well | What Creates Friction | Adopted in TraceIP | Rejected in TraceIP |
|---|---|---|---|---|
| **CheckMyIP** (`checkmyip.com/ip-lookup`) | Immediate above-the-fold IP hero, dual-stack awareness, clear Location/ISP/ASN labels, honest geo confidence notes | Broad top navigation & sign-up links, VPN affiliate CTAs, "Open in Maps" implying street precision, long SEO wall | Answer-first hero, plain-language 4-field details grid, honest city-level accuracy framing, compact FAQ | Navigation sprawl, VPN upsells, external map links, risk/blacklist sidebars, accounts, SEO walls |
| **IP-API** (`ip-api.com`) | Compact tabular data grid, crisp separation of location vs. network fields, developer-friendly output formats (JSON/plain text) | Light-first dense dashboard, ad slots & extension promos, alarmist leak/privacy warnings, multi-panel competition | Tabular monospace numerals (`tabular-nums`), 2×2 core details grid, multi-format copy (`IP`, `JSON`, `Summary`) | Ads, promos, embedded street maps, radar/sonar scanner effects, privacy scores, browser fingerprinting |

### Improvements in `PRD_v2.md`

1. **Brand & Zero-Clutter Header**: Named **TraceIP** and removed the theme switcher altogether (`dark-only`), leaving only the wordmark in the header.
2. **One-Click Multi-Format Copy**: Added a compact segmented format selector (`IP` | `JSON` | `Summary`) right next to the primary `Copy` button.
3. **Transparent Earth Sphere Geolocation**: Replaced street maps and radar/sonar visuals with a zero-dependency Canvas 2D orthographic transparent Earth sphere plotting approximate `(latitude, longitude)` coordinates with drag-to-rotate and one-click `Center on IP`.
4. **Server-Backed + Standalone Single-HTML Export**: Runs on Express (`/api/ip`) for trusted server-side IP resolution while also compiling a self-contained single-file HTML export (`public/traceip-standalone.html`).

---

## Features

- **Instant IP Resolution**: Displays IPv4 or IPv6 in oversized tabular `JetBrains Mono` typography with unboxed `·`-separated metadata (`IPv4 · Detected via ISP · City, Country`).
- **One-Click Format Copy (`IP` | `JSON` | `Summary`)**: Copies raw IP, structured JSON, or a formatted plain-text summary with `aria-live` confirmation and automatic text-selection fallback if clipboard access is denied.
- **Transparent Earth Sphere**: Renders translucent front and back-hemisphere coastlines, latitude/longitude graticules, and a coordinate marker + city-level uncertainty ring—no radar sweeps or external map requests.
- **4-Field Details + Technical Disclosure**: Shows `Location`, `ISP / Organization`, `ASN`, and `Time zone`, plus an expandable `Technical details` section for coordinates, accuracy radius, reverse hostname (resolved on demand), data source, and UTC timestamp.
- **Honest Local / Private Network Handling**: Never displays `127.0.0.1` or RFC 1918 addresses as a public IP; instead offers an explicit `Resolve Public Egress` button when accessed locally.
- **Standalone Single-File HTML Export**: Available via `GET /traceip-standalone.html?download=1` or directly from `public/traceip-standalone.html`.

---

## Quick Start

### Prerequisites

- Node.js 22+
- npm

### Installation & Development

```bash
npm install
npm run dev
```

The Express + Vite server runs on `http://localhost:3000`.

### Build (Web App + Standalone Single-File HTML)

```bash
npm run build
```

This produces:
- `dist/` — standard production Vite client bundle served by `server.ts` (`npm start`)
- `public/traceip-standalone.html` — self-contained single-file HTML export with all CSS, JS, Canvas globe geometry, and inline SVG icons bundled into one file

To build only the standalone single-file HTML export:

```bash
npm run build:single
```

### Testing & Type Checking

```bash
npm test
npm run lint
```

---

## API Contract

| Endpoint | Method | Purpose |
|---|---|---|
| `/api/ip` | `GET` | Resolves visitor public IP from trusted proxy headers (`cf-connecting-ip`, `x-real-ip`, right-to-left `x-forwarded-for`, or socket), normalizes `::ffff:` IPv4-mapped IPv6, and returns geo/ASN metadata (`Cache-Control: private, no-store`). Pass `?include_hostname=1` to resolve reverse DNS on demand. |
| `/api/egress` | `GET` | Explicit user-triggered public egress resolution when running on localhost or a private network. |
| `/api/probe/:family` | `GET` | Lightweight dual-stack check for `v4` or `v6`. |
| `/traceip-standalone.html` | `GET` | Serves the standalone single-file HTML export (add `?download=1` for attachment download). |

### Security & Privacy Measures

- Rate-limited `/api/*` routes (`120 req/min` per masked subnet, returning `429` with `Retry-After`).
- Security headers on all responses: `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `X-Frame-Options: DENY`, `Permissions-Policy`.
- Privacy-preserving IP masking (`maskIpForPrivacy`) for rate-limit keys; zero cookies, zero tracking pixels, zero accounts.
