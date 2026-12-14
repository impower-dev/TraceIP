# TraceIP — Improved Product Requirements Document (v2.0)

| Field | Value |
|---|---|
| Status | Approved v2.0 (Supersedes Draft v1.0) |
| Date | 14 December 2026 |
| Product Name | **TraceIP** |
| Delivery Surface | Server-backed single-page web app + standalone single-file HTML export (`traceip-standalone.html`) |
| Visual Posture | **Dark-only** (no theme switcher, `#080B10` carbon slate canvas) |

---

## 1. Executive Summary

**TraceIP** is an ultra-focused public IP utility built around a single promise:

> **Open the page. See the IP websites see. Copy it in the format you need. Done.**

Compared to the v1.0 draft (`MyIP`), **TraceIP v2.0** makes four decisive upgrades grounded in direct observation of `checkmyip.com/ip-lookup` and `ip-api.com`:

1. **Zero-Distraction Dark-Only Interface**: Removes even the header theme toggle so the top bar holds only the `TraceIP` wordmark—zero navigation clutter, zero ads, zero login paths.
2. **One-Click Multi-Format Copy (`IP` | `JSON` | `Summary`)**: Upgrades the hero copy control with a compact segmented format selector so everyday callers get the raw IP, support callers get a clean text summary, and engineers get structured JSON in one click.
3. **Transparent Earth Sphere Geolocation (No Radar, No External Maps)**: Replaces traditional street maps and noisy radar/sonar scanner effects with a calm, zero-dependency transparent 3D orthographic Earth sphere that plots the IP's approximate `(latitude, longitude)` with an uncertainty ring—visually conveying network egress region without implying street-level accuracy.
4. **Dual Distribution (Server-Backed + Standalone Single-File HTML)**: Runs an authoritative Express backend (`/api/ip`, rate limiting, trusted proxy header parsing, security headers) while also compiling into a 100% self-contained single-file HTML export (`traceip-standalone.html`) that works locally or offline.

---

## 2. Reference Observation & Positioning Analysis

Observed on **14 December 2026** against `https://checkmyip.com/ip-lookup` and `https://ip-api.com`.

### 2.1 `checkmyip.com/ip-lookup`

- **What it does well**:
  - Places the public IP immediately at the top of the viewport with clear dual-stack (IPv4/IPv6) awareness.
  - Groups core details cleanly into plain-language Location and Network/ISP cards (City, Region, Country, ISP, ASN, Time zone).
  - Acknowledges geolocation confidence/limitations instead of pretending IP lookups are GPS-exact.
- **What creates friction**:
  - Broad top navigation, login/sign-up paths, and cross-tool links (WHOIS, blacklists, reverse DNS) compete with the primary lookup.
  - "Open in Maps" links and risk/blacklist panels shift user focus toward secondary diagnostics and imply street-level precision.
  - VPN/affiliate CTAs and long SEO content walls push utility below monetization.
- **What we adopt**:
  - Answer-first above-the-fold IP hero, plain-language 4-field metadata labels, dual-stack status clarity, and honest city-level accuracy framing.
- **What we reject**:
  - Navigation sprawl, sign-up/login gates, VPN affiliate CTAs, external map links, risk/blacklist sidebars, and long SEO walls.

### 2.2 `ip-api.com`

- **What it does well**:
  - Compact, high-scannability tabular layout separating location coordinates, ISP/ASN, and time zone cleanly.
  - Multi-format developer ergonomics (JSON, plain-text, CSV output) tailored to technical troubleshooting.
  - Clear non-logging commitment for anonymous lookups.
- **What creates friction**:
  - Light-first dashboard density, ad placements, browser-extension promos, and Pro/sign-in banners fragment attention.
  - Alarmist leak/privacy indicators and dense technical panels overwhelm users who simply want their current IP.
  - Embedded map widgets pull third-party assets and encourage over-interpreting approximate IP coordinates.
- **What we adopt**:
  - Tabular monospace alignment (`tabular-nums`), compact 2x2 structured metadata grid, and developer-friendly format choices (`IP`, `JSON`, `Summary`) directly in the copy bar.
- **What we reject**:
  - Ads, extension promos, embedded street maps, radar/sonar scanner effects, privacy scoring meters, WebRTC leak scare banners, and multi-panel cockpit clutter.

### 2.3 Competitive Positioning Matrix

| Dimension | CheckMyIP (`checkmyip.com/ip-lookup`) | IP-API (`ip-api.com`) | TraceIP (v2.0) |
|---|---|---|---|
| **Primary Job** | IP answer + multi-tool portal | API product + dense diagnostics | Instant IP answer + format copy |
| **Default Visual Mode** | Light-first | Light-first | **Dark-only (`#080B10`)** |
| **Header Controls** | Multi-item nav + Auth | Multi-item nav + Sign-in | **Wordmark only** |
| **Copy Experience** | Select / single IP copy | API URL / raw endpoints | **1-click `IP` · `JSON` · `Summary`** |
| **Geolocation Visual** | "Open in Maps" link | Embedded map + pins | **Transparent Earth Sphere (no radar)** |
| **Commercial / Ads** | VPN CTAs | Ads + extension promos | **None** |
| **Standalone Portability** | Web-only | Web/API-only | **Web app + Single-file HTML export** |

---

## 3. Core Functional & Experience Requirements

### 3.1 Simplicity Budget (Hard Constraints)

- **Header**: Wordmark (`TraceIP`) only. Zero nav links, zero theme switcher, zero pill badges.
- **Above the fold**: H1 (`What is my IP address?`), oversized tabular-monospace IP, unboxed `·`-separated status line, segmented format selector (`IP` | `JSON` | `Summary`), `Copy` button, and `Refresh` icon button.
- **Core Details Card**: Exactly 4 primary fields (`Location`, `ISP / Organization`, `ASN`, `Time zone`) plus one in-place `Technical details` disclosure (`Latitude / Longitude`, `Accuracy radius`, `Data source`, `Generated at`).
- **Transparent Earth Sphere**: Paired cleanly alongside the 4-field details grid on desktop (`1440px` layout) and stacked below on mobile (`320px+`). Renders a transparent wireframe/continental globe rotating smoothly to the IP's approximate `(lat, lon)` with pointer drag-to-inspect and a `Center on IP` reset control. **Strictly zero radar sweeps, sonar rings, or pulsing dots.**
- **FAQ & Footer**: 4 concise native `<details>` questions below the card, plus a clean footer with Privacy/Accuracy notes and a `Download Standalone HTML` action.

### 3.2 Copy Formats

1. **`IP`**: Copies only the trimmed primary IP string (e.g., `203.0.113.42`).
2. **`JSON`**: Copies formatted JSON containing `ip`, `version`, `location`, `network`, and `meta`.
3. **`Summary`**: Copies a clean plain-text block ideal for support tickets:
   ```text
   IP: 203.0.113.42 (IPv4)
   Location: Amsterdam, North Holland, Netherlands
   ISP: Example ISP B.V. (AS64500)
   Timezone: Europe/Amsterdam
   Checked: 2026-12-14T12:45:00Z
   ```

### 3.3 Screen States & Edge Cases

- **Happy Path**: Displays primary IPv4/IPv6 address, secondary family line (when probed), 4 detail fields, and centered transparent Earth sphere marker.
- **Private / Local Network (`127.0.0.1`, `10.x`, `172.16-31.x`, `192.168.x`, `::1`, `fc00::/7`)**: Never fakes a public IP. Displays an honest private-network state explaining why no public edge IP was seen on the direct socket and provides an explicit, user-triggered **"Resolve Public Egress"** action (and never fires third-party lookups automatically on initial server load).
- **Standalone Single-HTML (`file://` or static open)**: When opened directly without the Express server, displays the TraceIP interface cleanly and allows one-click client-side public egress detection (`Resolve Public Egress`) while retaining all formatting, copy, and Earth sphere features offline.
- **Rate Limit (`429`) / API Error / Offline**: Retains the last known valid IP and details, displays a clear inline error banner with `Retry`, and respects `Retry-After`.
- **Clipboard Denied**: Selects the IP/output text and prompts `"Press Ctrl/Cmd+C to copy"`.

---

## 4. Technical Architecture & Security

- **Server (`server.ts` on Port 3000)**:
  - `GET /api/ip`: Extracts client IP via trusted proxy chain (`X-Forwarded-For` rightmost untrusted hop / `CF-Connecting-IP` / `X-Real-IP` / socket address), normalizes IPv4-mapped IPv6 (`::ffff:x.x.x.x`), classifies private/reserved ranges, enforces per-IP sliding-window rate limiting (`120 req/min`, returning `429` + `Retry-After`), and performs cached server-side geo/ASN enrichment with `Cache-Control: private, no-store`.
  - `GET /api/probe/v4` & `GET /api/probe/v6`: Lightweight family probe endpoints returning `{ ip, version }`.
  - `GET /traceip-standalone.html`: Serves the self-contained single-file HTML artifact with `Content-Disposition: attachment` when `?download=1` is passed.
  - Security Headers: `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `X-Frame-Options: DENY`, `Permissions-Policy`.
- **Transparent Earth Sphere (`EarthSphere.tsx`)**:
  - Pure HTML5 Canvas 2D orthographic projection (`alpha: true`) using embedded compact world continent polygon coordinates and 15° graticule meridians/parallels.
  - Renders both faint far-side (transparent back-hemisphere) and crisp front-side landmass/graticule geometry so the sphere reads unmistakably as a transparent Earth without heavy WebGL/Three.js overhead.
  - Marks the IP's approximate `(lat, lon)` with a clean `#7DD3FC` coordinate ring and cross-hair indicator—zero radar sweeps.
- **Privacy Guarantee**:
  - Zero cookies, zero ads, zero user accounts, zero raw-IP logging in persistent storage.
