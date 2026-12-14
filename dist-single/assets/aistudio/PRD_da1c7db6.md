# MyIP — Product Requirements Document

| Field | Value |
|---|---|
| Status | Draft v1.0 |
| Date | 14 December 2026 |
| Owner | TBD |
| Working name | **MyIP** (brand and domain TBD) |
| Surface | Public, single-page web app |
| Target launch | MVP, ~4 weeks from kickoff |
| Design default | **Dark** |

---

## 1. Summary

MyIP is a deliberately small public-IP lookup tool. A visitor opens the page and immediately sees the public IP address websites see, with one-click copy, a plain-language location/network summary, and a refresh action. There is no account, no ad, no map, no tool catalog, no VPN upsell, and no content wall.

The product is intentionally **narrower** than either "https://checkmyip.com/ip-lookup" or "https://ip-api.com". It competes on clarity, speed, and a calm dark-first interface rather than on data breadth. The core promise:

> **Open the page. See your IP. Copy it if you need it. Done.**

Success means a first-time visitor can answer “What is my IP?” in under a second and copy it without instruction.

---

## 2. Problem and opportunity

People search “what is my IP” for a handful of quick, low-attention tasks: checking whether a VPN is active, sharing an address with support, verifying a network change, or understanding what a website can see. They want an answer, not a dashboard.

The two reference products both answer the question, but surround the answer with monetization and breadth:

- **[CheckMyIP.com](https://checkmyip.com/ip-lookup)** is light-first, with a broad navigation (Tools, Videos, Pricing, API, Community, Sign Up/Login), IPv4/IPv6 tabs, a location card with an “Open in Maps” link, a VPN call-to-action, and long SEO guides below the fold.
- **[https://ip-api.com](https://ip-api.com)** is a light, data-dense dashboard with ad slots, an extension promotion, sign-in, a large tool catalog, a Privacy Index, an embedded map, and multiple technical panels.

Both are useful, credible utilities. Both also make the user work harder than necessary to complete the single job. There is room for a product that is **faster, quieter, dark by default, and honest about what an IP reveals** — without pretending to be a security suite.

### Opportunity statement

> Build the cleanest “what is my IP” page on the web: one answer, one copy action, four useful facts, and nothing competing for attention.

---

## 3. Reference review

Observed on **14 December 2026**. Both references render **light-first**; this is a clear visual differentiation opportunity for a dark-default product.

### 3.1 [CheckMyIP.com](https://checkmyip.com/ip-lookup)

**What it does well**

- The answer is the hero: a large IPv4 address, IPv6 tab, and clear “What Is My IP?” heading.
- Plain-language location card: city, state/region, country, postal code, time zone, ISP, and ASN.
- The address is the largest visual element and easy to select.
- Deep explanatory content and related tools support SEO and first-time understanding.
- Long-established brand trust.

**What creates friction**

- Tool sprawl in the top navigation and sign-up/login paths.
- An “Open in Maps” link that implies more location precision than IP geolocation can provide.
- A “Hide My IP with a VPN” call-to-action competing with the answer.
- A long content wall below the core result.
- The overall experience is optimized for search capture and monetization, not for a single quick task.

**What we adopt**

- Immediate answer above the fold.
- Plain labels and a compact location/network card.
- Clear IPv4/IPv6 status, without tabs.
- A short, useful explainer below the result.

**What we reject**

- Broad navigation, accounts, pricing/API upsells, VPN CTA, maps/map links, long SEO walls.

### 3.2 [https://ip-api.com](https://ip-api.com)

**What it does well**

- Compact, scannable data grid: IPv4, IPv6, DNS, ISP, hostname, postal code, region, location, ASN, connection type.
- Privacy Index gives a quick reason to care beyond the raw address.
- System/time details are available for users who want them.
- Clear visual hierarchy inside each panel.

**What creates friction**

- Ad slots, a browser-extension promo, and sign-in compete with the answer.
- Dense panels, maps, privacy warnings, and tool navigation make it a diagnostics dashboard rather than a single-purpose page.
- Alarmist red warnings (“WebRTC is leaking your IP”) are useful to specialists but overwhelming for a passerby.
- The page asks for attention in many directions at once.

**What we adopt**

- A compact, tabular presentation for secondary facts.
- Explicit IPv4/IPv6 status.
- A restrained “what this means” explanation instead of unexplained data.

**What we reject**

- Ads, extension promos, sign-in, tool catalog, maps, privacy scoring, leak warnings, system fingerprinting, JA3/HTTP-header panels in v1.

### 3.3 Positioning takeaway

| Dimension | CheckMyIP.com | ip-api.com | MyIP |
|---|---|---|---|
| Primary job | IP answer + tools/content | IP + privacy/network diagnostics | IP answer only |
| Default theme | Light | Light | **Dark** |
| Navigation | Broad | Broad | Wordmark + theme control |
| Commercial | VPN CTA | Ads + extension promo | **None in v1** |
| Account | Sign up/login | Sign in | **None** |
| Map | Open in Maps link | Embedded map | **No** |
| Result density | Medium-high | High | **Low** |
| Tone | Informational | Diagnostic | **Calm, plain language** |

The wedge is not more data. It is **less noise, faster answer, better default**.

---

## 4. Goals, non-goals, principles

### Goals

| ID | Goal | Measure |
|---|---|---|
| G1 | Show the visitor’s public IP immediately | IP visible in initial HTML or within 1 s on a warm connection |
| G2 | Make copying effortless | Copy completes in one click; ≥8% of successful sessions copy |
| G3 | Keep the page genuinely simple | ≤3 content sections, ≤6 visible data fields, zero modals |
| G4 | Deliver a polished dark-first experience | Dark is the first-visit default; no white flash; WCAG 2.2 AA |
| G5 | Respect privacy | No raw IP in analytics; no third-party requests at load; no account |
| G6 | Be fast and robust | p75 LCP ≤1.2 s mobile, TTFB ≤400 ms, graceful failure states |

### Non-goals

- N1. Become a full IP toolkit (WHOIS, DNS, reverse hosting, speed test, etc.).
- N2. Sell VPN, proxy, or “hide my IP” services.
- N3. Offer accounts, saved history, favorites, or personalized dashboards.
- N4. Provide precise geolocation; city-level is the honest maximum.
- N5. Run a public API product or bulk lookup service.
- N6. Publish a content farm or a large blog at launch.
- N7. Offer arbitrary IP lookup in v1. The page answers “my IP”, not “look up this IP”.

### Product principles

1. **Answer first.** The IP is the interface. Everything else is optional.
2. **One screen, one job.** If a feature does not help someone see or use their IP, it waits.
3. **Dark by default, not dark-only.** Respect the user’s choice after the first visit.
4. **No dark patterns.** No fake urgency, no scareware, no disguised ads, no forced sign-up.
5. **Explain, don’t alarm.** Say “This is the address websites see,” not “You are exposed.”
6. **Privacy by design.** Collect the minimum, retain the minimum, disclose the rest.
7. **Fast is a feature.** Performance budgets are product requirements, not engineering nice-to-haves.

### Assumptions

- Global English audience at launch; localization is post-MVP.
- Public, anonymous, mobile-first usage.
- One full-stack engineer plus part-time design is sufficient for the MVP; a solo builder should plan 4–5 weeks.
- Hosting will be an edge platform with access to the client IP and server-side geo lookup.
- Monetization is deliberately deferred. If introduced later, it must never appear above the answer.

---

## 5. Users and jobs to be done

| User | Context | Job | Success looks like |
|---|---|---|---|
| **Quick checker** | Searched “what is my IP” on mobile | “Tell me my public address now.” | Sees and optionally copies it in under 10 seconds. |
| **Remote worker** | Just connected to a VPN or changed networks | “Is my traffic exiting where I expect?” | Reads IP, city/country, ISP, and time zone with confidence. |
| **Support caller** | Agent asked for their IP | “Give me an address I can read aloud or paste.” | One-click copy or easy manual selection. |
| **Privacy-curious visitor** | Wants to know what a website can see | “What does this address reveal about me?” | Gets a short, accurate explanation; no fear tactics. |

### Jobs to be done

- When I open the page, I want my public IP immediately, so I can finish without scanning a dashboard.
- When I need to share it, I want one-click copy, so I don’t mistype an address.
- When I’ve changed networks, I want a refresh, so I can confirm the new address.
- When I see the extra details, I want plain labels and honest precision, so I understand what is and isn’t known.

---

## 6. Scope

### 6.1 MVP (P0)

- One product route: `/`.
- Public IPv4 and IPv6 detection, with graceful single-stack handling.
- Large, selectable IP display.
- One-click copy with visible and announced confirmation.
- Refresh action with non-destructive loading state.
- Compact details: approximate location (city, country), ISP/organization, ASN, time zone.
- Expandable technical details: IP version, approximate coordinates + accuracy radius, hostname if cheaply available.
- Dark-first design with light/system theme option.
- Loading, no-IP, geo-unavailable, offline, and API-error states.
- Mobile-first responsive layout down to 320 px.
- Accessibility to WCAG 2.2 AA.
- SEO fundamentals: SSR content, title, description, canonical, Open Graph, short FAQ.
- Privacy-first analytics with no raw IP.
- Privacy policy and terms pages.
- Security headers, rate limiting, and trusted client-IP parsing.

### 6.2 P1 (post-launch, only if validated)

- “What does this mean?” contextual explainers for ISP, ASN, and time zone.
- Optional WebRTC leak self-check (explicitly user-triggered, no alarmist language).
- Shareable text summary (copy “My IP is …”).
- Arbitrary IP lookup on a separate route.
- Lightweight map, only if it can be done without third-party requests and without implying precision.
- PWA/offline shell.
- Localization (starting with `id-ID` if audience data supports it).
- A small API for partners, only with abuse controls and a separate product decision.

### 6.3 Explicitly out of scope

Accounts, saved history, VPN/affiliate offers, ads, blog/content farm, DNS/WHOIS/reverse-hosting tools, speed test, browser extension, bulk lookup, port scanner, privacy score, system fingerprinting, and “hide my IP” functionality.

### 6.4 Simplicity budget

These are hard design constraints, not aspirations:

| Constraint | Limit |
|---|---|
| Product routes | 1 (`/`) + legal pages |
| Header navigation items | 0 (wordmark + theme toggle only) |
| Primary CTAs above the fold | 1 (Copy) + 1 icon action (Refresh) |
| Visible data fields | 4, plus an optional “Technical details” disclosure |
| Primary content sections | 3 (answer, details, FAQ) |
| Modals / interstitials | 0 |
| Third-party requests on load | 0 |
| Ads / affiliate links | 0 |
| Initial JS | ≤50 KB gzip |
| Total page weight | ≤250 KB |
| Above-the-fold copy | ≤30 words, excluding the IP itself |

---

## 7. Experience

### 7.1 Page anatomy

1. **Header** — wordmark left; compact theme control right. No navigation, no sign-in, no promotional pill.
2. **Answer hero** — small H1 “What is my IP address?”, oversized monospace IP, family label (IPv4/IPv6), copy button, refresh icon, and a neutral status line: “Detected via [ISP] · [City, Country]”.
3. **Dual-stack line** — the other address family appears underneath when available. If unavailable, distinguish no route (“Not available on this network”) from a failed check (“Check unavailable”).
4. **Details card** — four rows: Location, ISP/Organization, ASN, Time zone. A single “Technical details” disclosure reveals coordinates (approximate), accuracy radius, hostname (if available), and data source attribution.
5. **Short explainer** — three or four questions: “What is a public IP?”, “Why does it change?”, “What can a website learn from it?”, “IPv4 vs IPv6?”.
6. **Footer** — Privacy, Terms, Contact, “No account. No ad tracking.” and data-source attribution.

No map. No sidebar. No related-tools grid. No newsletter.

### 7.2 Low-fidelity wireframe

```text
┌──────────────────────────────────────────────────────────────┐
│  [mark] MyIP                                         ◐ Theme │
│                                                              │
│                  WHAT IS MY IP ADDRESS?                      │
│                                                              │
│                 203.0.113.42          [ Copy ]  [ ↻ ]        │
│                 IPv4 · Detected                              │
│                 IPv6: 2001:db8::1                            │
│                                                              │
│                 Detected via Example ISP · Amsterdam, NL     │
│                                                              │
│  ┌───────────────────────┬───────────────────────────────┐   │
│  │ Location              │ ISP / Organization            │   │
│  │ Amsterdam, Netherlands│ Example ISP B.V.              │   │
│  ├───────────────────────┼───────────────────────────────┤   │
│  │ ASN                   │ Time zone                     │   │
│  │ AS64500               │ Europe/Amsterdam (UTC+01:00)  │   │
│  └───────────────────────┴───────────────────────────────┘   │
│                 [ Technical details ▾ ]                      │
│                                                              │
│  What is a public IP?   Why does it change?   IPv4 vs IPv6   │
│                                                              │
│  Privacy · Terms · Contact       No account. No ad tracking. │
└──────────────────────────────────────────────────────────────┘
```

The illustration shows an IPv4-first visit; the primary slot always displays the address family used to reach the site.

### 7.3 Primary interactions

| Action | Behavior |
|---|---|
| Page load | Server renders the observed public IP and details. No blank “loading” hero on a healthy connection. |
| Copy | Copies the exact address with no whitespace. Button becomes “Copied” for 2 s. Failure shows “Press Ctrl/Cmd+C to copy” with the address focused. |
| Refresh | Fetches `/api/ip` again. Keeps the old value visible; shows a small spinner; on failure preserves the old value and shows a retry message. |
| Theme | Cycles Dark → Light → System. Selection persists in `localStorage`. First visit is Dark even if the OS is light. |
| Technical details | Expands in place; no modal. Remembers state per session only. |
| FAQ | Native `<details>` elements or accessible disclosure. No accordion library. |

### 7.4 Visual direction

**Mood:** quiet, precise, modern utility. A dark instrument panel, not a hacker dashboard. One accent color. Generous negative space. The IP address is the only “loud” element.

**Design tokens (initial)**

| Token | Value | Use |
|---|---|---|
| `--bg` | `#080B10` | Page background |
| `--surface` | `#10161E` | Details card |
| `--surface-raised` | `#151D27` | Hover/expanded surfaces |
| `--border` | `#24313D` | Hairlines and card borders |
| `--text` | `#F2F6F9` | Primary text |
| `--muted` | `#9AA8B6` | Labels and secondary copy |
| `--accent` | `#7DD3FC` | Focus, links, copy confirmation |
| `--success` | `#4ADE80` | “Detected” status only |
| `--danger` | `#F87171` | Errors only |
| `--radius` | `16px` | Cards and buttons |
| `--max-width` | `960px` | Content container |

**Type**

- UI: Inter (self-hosted `woff2`) with system sans-serif fallback.
- IP: JetBrains Mono or IBM Plex Mono, tabular numerals, `font-variant-numeric: tabular-nums`.
- Hero IP size: `clamp(2.5rem, 8vw, 5rem)`, weight 600, tight tracking.
- Long IPv6 addresses: `overflow-wrap: anywhere`; never clip or force horizontal page scroll.

**Visual rules**

- No glassmorphism, neon glow, grid background, or animated particles.
- One subtle radial wash behind the hero is acceptable; no image assets required.
- Borders are 1 px and low-contrast; no heavy drop shadows.
- Status is conveyed with text + icon, never color alone.
- Motion is 150–200 ms and disabled under `prefers-reduced-motion`.

### 7.5 Screen states

| State | What the user sees |
|---|---|
| **Happy path, dual-stack** | Primary family hero + other family line, four detail rows, status line, copy/refresh enabled. |
| **Single-stack** | Available family is primary; other family says “Not available on this network” after a probe. |
| **Probe error** | Primary answer stays intact; other family says “{IPv4\|IPv6} Check unavailable” with no false claim about the network. |
| **Loading (initial)** | Fixed-size skeleton that matches the final IP line; no layout jump. |
| **Loading (refresh)** | Old address remains; small spinner on the refresh control; copy remains available. |
| **No public IP** | “We can’t determine a public IP from this connection.” Short explanation of private networks, local development, or a proxy hiding the client address; no fake address. |
| **Geo unavailable** | IP still shown; details card says “Location unavailable”; ISP/ASN shown if known. |
| **API error / 429** | “We couldn’t refresh your IP.” Retry button; previous value retained if one exists. |
| **Offline** | “You’re offline. Showing the last address we detected in this tab, if any.” |
| **Clipboard denied** | “Press Ctrl/Cmd+C” with the address selected and focused. |
| **No JavaScript** | Server-rendered IP and details remain visible; address is selectable; a note explains that copy/refresh need JavaScript. |
| **Reduced motion** | No shimmer; instant state changes; no animated checkmark. |

---

## 8. Functional requirements

| ID | Priority | Requirement | Acceptance criteria |
|---|---|---|---|
| FR-01 | P0 | Resolve and display the visitor’s public IP on first load. | `GET /` returns HTML containing the observed address, or a clear unavailable state. Never render `0.0.0.0`, `127.0.0.1`, or a private address as the public result. |
| FR-02 | P0 | Support IPv4 and IPv6. | Page shows the family used to reach the site and probes the other family. “Not available on this network” appears only after a network-level failure; endpoint errors show “Check unavailable”, never an assumption about the visitor’s network. |
| FR-03 | P0 | Copy the displayed address. | One click copies the primary address exactly, with no whitespace. Label changes to “Copied”; a polite live region announces it. Works with keyboard. Fallback message if Clipboard API is denied. The secondary family remains selectable. |
| FR-04 | P0 | Refresh the address. | Clicking refresh re-fetches `/api/ip`; old value stays visible; success updates value/time; failure preserves old value and offers retry. |
| FR-05 | P0 | Show four useful details. | Location (city, country), ISP/Organization, ASN, and IANA time zone are shown when available. Missing values render “Unavailable”, never blank or guessed. |
| FR-06 | P0 | Dark-first theme. | First visit renders dark regardless of OS preference. No white flash. Toggle supports Dark, Light, System; choice persists. `color-scheme` and `theme-color` are set correctly. |
| FR-07 | P0 | Responsive layout. | Usable at 320 px width; no horizontal page scroll; long IPv6 wraps; touch targets ≥44×44 px. |
| FR-08 | P0 | Accessible by keyboard and screen reader. | Logical tab order; visible focus ring; semantic headings; copy/refresh have accessible names; contrast ≥4.5:1 for body text; `prefers-reduced-motion` respected. |
| FR-09 | P0 | Keep the page clean. | Zero ads, zero affiliate CTAs, zero sign-in, zero modals, zero third-party requests at load. Header has only wordmark + theme control. |
| FR-10 | P0 | Be discoverable without compromising the answer. | Server-rendered H1 and copy, unique title/meta description, canonical URL, Open Graph/Twitter tags, XML sitemap, `robots.txt`. IP never appears in URL, title, or share metadata. |
| FR-11 | P0 | Measure without collecting IPs. | Analytics events exclude raw IP, city, ASN, and full user agent. No cookies if a cookieless provider is used. Global Privacy Control / Do Not Track respected where applicable. |
| FR-12 | P0 | Resist abuse and header spoofing. | Client IP comes from a trusted platform header/proxy chain, not an arbitrary `X-Forwarded-For`. `/api/ip` is rate-limited (e.g. 120 req/min/IP, tuned after launch) and returns `429` with `Retry-After`. |
| FR-13 | P0 | Work without client JavaScript. | SSR IP and details are visible and selectable; a short `<noscript>` note explains that copy/refresh need JavaScript. |
| FR-14 | P0 | Explain failures honestly. | Every error path has human copy and a next action. No infinite spinners. Refresh failures never erase the last known value. |
| FR-15 | P1 | Provide technical details on demand. | Disclosure shows approximate coordinates + accuracy radius, hostname (if available), data source, and IP version. Hidden by default; hostname is resolved only when the disclosure is opened. |

---

## 9. Technical requirements

### 9.1 Recommended architecture

- **Framework:** Astro with server rendering (recommended; keeps client JS tiny). Use another server-rendered framework only if it can meet the 50 KB JS budget in §6.4.
- **Rendering:** edge/server rendering for `/` so the primary IP is in the initial HTML. Static shell alone is not sufficient for the “instant answer” requirement.
- **API:** same-origin `GET /api/ip` for refresh; CORS-enabled family probes on dedicated dual-stack subdomains.
- **Geo:** MaxMind GeoLite2 City + ASN loaded server-side, refreshed weekly. No client-side third-party geo call.
- **Storage:** no database for v1. No accounts, no history.
- **Rate limiting:** enforced at the edge/WAF; no application database required.
- **Assets:** self-hosted fonts, CSS, and icons. No runtime third-party JS.
- **Analytics:** cookieless, first-party (self-hosted or proxied) so the page keeps zero third-party requests at load.

### 9.2 Request flow

```text
Visitor
  │
  ├─ GET https://myip.example/ ──► CDN/WAF ──► edge renderer
  │                                             ├─ trusted client IP
  │                                             ├─ geo/ASN lookup (local DB)
  │                                             └─ HTML with answer + details
  │
  ├─ GET https://myip.example/api/ip ──► same-origin refresh
  │
  ├─ GET https://v4.myip.example/api/ip ──► A-only host ──► observed IPv4
  └─ GET https://v6.myip.example/api/ip ──► AAAA-only host ──► observed IPv6
```

The API returns only what the server observes. It never trusts an IP supplied in a query string, body, or arbitrary header.

### 9.3 Dual-stack detection

Showing both IPv4 and IPv6 is a core expectation created by the reference products, but it cannot be done from a single request:

- The `/` request reveals only the family the browser used to reach the site.
- After first paint, the client probes `v4.` and `v6.` hosts in parallel with a 1.5 s timeout.
- `v4.` must be **A-only** and `v6.` **AAAA-only**; a dual-stack hostname would not prove the other family is absent.
- Probe requests use `credentials: "omit"`, `cache: "no-store"`, and must not block LCP.
- Probe endpoints return only `{ "ip": "...", "version": 4 }` (or `6`); geo details are resolved once for the primary address.
- A network-level failure shows “Not available on this network”. An endpoint error shows “{IPv4|IPv6} Check unavailable”. Neither case claims the visitor has disabled IPv6.
- The primary family is always available without JavaScript; the secondary family is progressive enhancement.

### 9.4 API contract

`GET /api/ip` — no request body, no query parameters.

**200 response**

```json
{
  "ip": "203.0.113.42",
  "version": 4,
  "location": {
    "city": "Amsterdam",
    "region": "North Holland",
    "country": "Netherlands",
    "country_code": "NL",
    "timezone": "Europe/Amsterdam",
    "latitude": 52.3676,
    "longitude": 4.9041,
    "accuracy_radius_km": 50
  },
  "network": {
    "isp": "Example ISP B.V.",
    "organization": "Example ISP",
    "asn": 64500
  },
  "meta": {
    "generated_at": "2026-12-14T03:45:00Z",
    "data_source": "maxmind-geolite2"
  }
}
```

**Error response**

```json
{
  "error": {
    "code": "IP_UNAVAILABLE",
    "message": "We could not determine a public IP address for this request."
  }
}
```

**Contract rules**

- `location` and `network` objects are nullable as a whole; individual fields use `null`, never `""`.
- Country codes use ISO 3166-1 alpha-2; time zones use IANA identifiers.
- `Cache-Control: private, no-store`; `Content-Type: application/json; charset=utf-8`.
- CORS allows only the apex site and its probe subdomains; no credentials.
- `429` includes `Retry-After`.
- No IP or geolocation data in response headers beyond the JSON body.

### 9.5 Client IP resolution

- Use the hosting platform’s trusted client-IP primitive first (e.g. Vercel/Cloudflare request metadata).
- If parsing a forwarding chain, trust only the known proxy hops and take the client entry immediately before the trusted edge — never the naive first value of an arbitrary `X-Forwarded-For`.
- Normalize IPv4-mapped IPv6 (`::ffff:203.0.113.42` → `203.0.113.42`).
- Validate with the platform’s IP parser. Reject malformed or private/reserved addresses.
- Never infer an IP from user input, cookies, or client-side JavaScript.

### 9.6 Geolocation rules

- City-level only. Do not display a street address, exact coordinates, or a map pin.
- Show coordinates only inside “Technical details”, with the accuracy radius and an explicit “approximate” label.
- If the IP belongs to a VPN, proxy, or corporate egress, the location is the **network entry point**, not necessarily the person. Label it neutrally.
- If the database has no record, show “Location unavailable” while still showing the IP.
- Display required MaxMind/GeoLite2 attribution in the footer and privacy policy.

### 9.7 Caching and performance

- Personalized HTML: `Cache-Control: private, no-store`; do not cache a page containing someone’s IP at a shared CDN.
- `/api/ip`: no-store.
- Static assets: fingerprinted, `immutable`, long max-age.
- Geo database: loaded at cold start, held in memory, refreshed weekly out of band.
- No blocking third-party calls before first paint.
- Preconnect only to required first-party probe origins, if measured as beneficial.

### 9.8 SEO

- Canonical URL: `https://myip.example/`.
- Title: `What Is My IP? See Your Public IPv4 & IPv6 Address | MyIP` (final brand TBD).
- Meta description: “See your public IP address instantly. Check IPv4 and IPv6, approximate location, ISP, ASN, and time zone. No account, no ads, dark by default.”
- One H1: “What is my IP address?”
- Short FAQ with `FAQPage` structured data (3–4 questions, no keyword stuffing).
- Static Open Graph image with no user IP; never generate a per-visitor share image.
- `sitemap.xml` and `robots.txt`; no indexable per-IP URLs; disallow `?ip=`.
- Content is server-rendered and readable without JavaScript.

---

## 10. Non-functional requirements

| Area | Requirement |
|---|---|
| **Performance** | p75 mobile: LCP ≤1.2 s, TTFB ≤400 ms, CLS ≤0.05, INP ≤200 ms. Initial JS ≤50 KB gzip; total page ≤250 KB. |
| **Availability** | 99.9% monthly uptime target. Graceful degradation if the geo provider or secondary probe fails. |
| **Browsers** | Last two major versions of Chrome, Safari, Firefox, and Edge; iOS Safari and Android Chrome. |
| **Accessibility** | WCAG 2.2 AA. Keyboard-complete, screen-reader tested, 200% zoom, 320 px reflow, reduced motion. |
| **Security** | HTTPS/HSTS; CSP; `X-Content-Type-Options: nosniff`; `Referrer-Policy: no-referrer`; `Permissions-Policy` deny unused features; rate limits; no secrets in client code. |
| **Privacy** | No raw IP in analytics; no fingerprinting; no ad tech; minimal server logs; documented retention. |
| **Observability** | Server error rate, latency, 429 rate, probe failure rate, geo-null rate. Logs mask or truncate IPs; no third-party RUM that receives IPs. |
| **Resilience** | No infinite spinners; all failures have a retry or fallback; last known IP survives refresh errors. |
| **Maintainability** | One product route, typed API contract, unit tests for IP parsing and formatting, no unnecessary dependencies. |

---

## 11. Privacy, security, and legal

### Data inventory

| Data | Purpose | Storage | Retention |
|---|---|---|---|
| Request IP | Determine and display the visitor’s IP; rate limiting | Edge/server memory and masked logs | Not persisted in app DB; masked logs ≤24 h |
| Geo/ASN lookup | Show approximate location and network | Local GeoLite2 database | No per-request storage |
| Theme preference | Remember dark/light/system | Browser `localStorage` | Until cleared by user |
| Analytics events | Understand aggregate usage | Cookieless analytics provider | Per provider policy, no IP |
| Contact email | Support | Helpdesk | As needed, then deleted |

### Privacy requirements

- IP addresses are personal data in several jurisdictions (including the EU). Publish a plain-language privacy policy before launch.
- Prefer a cookieless, first-party analytics tool (self-hosted Plausible/Umami, or a proxied endpoint). If cookies are introduced, add consent management before they fire.
- Do not log full IPs in application logs. If abuse investigation requires it, truncate (e.g. zero the last IPv4 octet / last 80 IPv6 bits) and retain ≤24 hours.
- Never send IP, city, ASN, or full user agent to analytics.
- Respect Global Privacy Control and Do Not Track as applicable.
- No dark-pattern consent banner if no non-essential cookies are used.
- Provide a contact path for privacy requests.

### Security requirements

- Enforce HTTPS and HSTS.
- CSP: `default-src 'self'`; scripts/styles self-hosted with nonces or hashes; `connect-src` limited to self and the two probe hosts; `frame-ancestors 'none'`; `base-uri 'none'`.
- Rate-limit `/api/ip` and probe endpoints; monitor for scraping and header abuse.
- Validate and normalize all IP data before rendering; escape all output.
- Keep dependencies minimal and patched; no client-side secrets.
- Do not build an open proxy or reflection endpoint.
- Run a security-header and dependency scan before launch.

### Legal

- Privacy Policy, Terms of Use, and Contact page live before public launch.
- MaxMind/GeoLite2 attribution and license terms respected.
- Trademark check for the final name/domain; “WhatIsMyIP” is a generic phrase but competitor branding must not be imitated.
- If targeting the EU/UK, document legal basis (legitimate interest for a user-requested lookup) and retention; cover CCPA/CPRA rights for California.

---

## 12. Analytics and success metrics

### North-star metric

**Successful answer rate** = sessions where a public IP is displayed ÷ sessions where the page loads. Target: **≥99%**.

### Funnel

`page_view` → `ip_resolved` → `copy_ip` or `details_open` → optional `refresh_ip`

### Targets for the first 90 days

| Metric | Target |
|---|---|
| Successful answer rate | ≥99% |
| Copy rate | ≥8% of successful sessions |
| Refresh rate | 3–8% (signals VPN/network checking without dominating) |
| p75 LCP (mobile) | ≤1.2 s |
| p75 TTFB | ≤400 ms |
| CLS | ≤0.05 |
| API/probe error rate | <1% |
| 5-user usability test | 5/5 can see the IP; 4/5 can copy without help |
| Organic search clicks | Baseline + 20% by day 90 (target to validate) |

Traffic targets are intentionally not fixed until the domain, launch channel, and SEO plan are confirmed.

### Events

| Event | Properties | Never include |
|---|---|---|
| `page_view` | `path`, `referrer_group` | IP, city, ASN, full UA |
| `ip_resolved` | `family` (`v4`/`v6`/`dual`), `has_geo` (bool) | IP, city, ASN |
| `copy_ip` | `family` | IP |
| `refresh_ip` | `result` (`success`/`error`) | IP |
| `details_open` | `section` | — |
| `theme_change` | `theme` (`dark`/`light`/`system`) | — |
| `error_shown` | `code` | IP, headers |

### Guardrail metrics

- Error rate, 429 rate, probe failure rate, and geo-null rate.
- No increase in page weight or third-party requests without a documented exception.
- No analytics event may contain an IP or precise location. Audit before launch.

---

## 13. Risks and mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| “Just another IP checker” — no reason to return | Low differentiation | Win on speed, calm design, dark default, and zero ads; keep the page memorable and fast. |
| Incumbent SEO dominance | Slow organic growth | Nail intent-matched title/H1/FAQ, performance, and clean UX; avoid a content arms race. |
| IP geolocation is wrong | User distrust | Label as approximate; show accuracy radius in technical details; never show a map pin. |
| VPN/proxy changes apparent location | Confusion | Explain that the result is the network entry point; avoid definitive claims about the user’s physical location. |
| Header spoofing or proxy misconfiguration | Wrong IP shown | Use platform trusted IP only; test behind CDN and direct origin; never accept client-supplied IP. |
| Dual-stack probe adds JS and failure states | Complexity, slower page | Load probes after first paint, 1.5 s timeout, progressive enhancement, explicit “not available” copy. |
| Geo provider cost/licensing | Budget or legal issue | Start with GeoLite2 local; document attribution; keep provider behind an interface. |
| Privacy/regulatory complaint | Legal and brand risk | No raw-IP analytics, short log retention, published policy, data minimization. |
| Abuse/scraping of the API | Cost, reliability | Rate limits, WAF, no bulk endpoint, monitor anomalies. |
| Dark theme readability | Accessibility risk | Light theme option, contrast testing, no pure-black/neon palette, respect reduced motion. |
| Scope creep toward “IP suite” | Loses the wedge | Enforce the simplicity budget; all new features require an explicit PRD change. |

---

## 14. Delivery plan

Assumes one full-stack engineer and part-time design support. A solo builder should add ~1 week.

| Phase | Duration | Deliverables |
|---|---|---|
| **0. Decisions** | 2 days | Final name/domain, host, geo provider, analytics choice, copy sign-off. |
| **1. Foundation** | 4 days | Design tokens, page shell, responsive hero, theme system, API contract, test harness. |
| **2. Core** | 5 days | Edge IP resolution, GeoLite2 integration, dual-stack probes, copy/refresh, all states. |
| **3. Polish** | 4 days | Details disclosure, FAQ, SEO metadata, a11y pass, analytics, privacy/terms pages. |
| **4. Validate** | 3 days | Cross-browser QA, Lighthouse/WebPageTest, security headers, load test, 5-user test, launch. |

**Total:** ~18 working days (about 4 weeks).

### Launch gates

- [ ] IP is correct behind the production CDN and in a direct-origin test.
- [ ] IPv4-only, IPv6-only, dual-stack, private-network, and offline paths verified.
- [ ] Copy works in Chrome, Safari, Firefox, Edge; fallback verified.
- [ ] Dark is the first-visit default; no white flash; light/system persist correctly.
- [ ] p75 performance budgets met on mobile.
- [ ] WCAG 2.2 AA checks pass; keyboard and screen-reader smoke tests complete.
- [ ] Zero third-party requests at load; zero ads; zero console errors.
- [ ] Analytics payload audit shows no IP or precise location.
- [ ] Privacy policy, terms, contact, and attribution live.
- [ ] `robots.txt`, sitemap, canonical, Open Graph, and structured data validated.
- [ ] Rate limiting and security headers verified.
- [ ] Rollback plan and uptime alerting in place.

---

## 15. Open questions

1. **Brand/domain:** what name and TLD will we use, and has trademark/domain availability been checked?
2. **Hosting:** Vercel or Cloudflare? This determines the trusted client-IP API and edge-cache behavior.
3. **Geo provider:** start with GeoLite2 local, or a managed API for faster setup? Budget for a commercial license?
4. **Dual-stack scope:** confirm both families are required at launch (recommended), including the two probe subdomains and wildcard TLS.
5. **Audience:** global English only, or Indonesia-first with `id-ID` localization?
6. **Monetization:** confirm no ads/affiliate in the first six months. If later, where is the single allowed slot?
7. **Analytics:** which cookieless provider, and who owns the privacy review?

---

## 16. Appendix — copy deck

| Location | Copy |
|---|---|
| H1 / eyebrow | What is my IP address? |
| Status | Detected via {ISP} · {City}, {Country} |
| Other family available | {IPv4\|IPv6}: {address} |
| Other family unavailable | {IPv4\|IPv6}: Not available on this network |
| Other family check error | {IPv4\|IPv6}: Check unavailable |
| Details labels | Location / ISP or organization / ASN / Time zone |
| Details empty | Unavailable |
| Copy button | Copy |
| Copy success | Copied |
| Copy failure | Press Ctrl/Cmd+C to copy |
| Refresh | Refresh IP |
| Refresh error | We couldn’t refresh your IP. Try again. |
| No public IP | We can’t determine a public IP from this connection. This can happen on a private network, in local development, or when a proxy hides the client address. |
| Geo unavailable | We know your IP, but we don’t have location details for it. |
| Offline | You’re offline. {Last known address, if available.} |
| No-JS note | Copy and refresh need JavaScript. You can select the address above and copy it manually. |
| Footer | No account. No ad tracking. · Privacy · Terms · Contact |
| FAQ 1 | **What is a public IP address?** The address websites see when you connect. It is assigned by your ISP or network, not by your device. |
| FAQ 2 | **Why does my IP change?** Your ISP may rotate it, or you may have switched networks, restarted a router, or connected to a VPN. |
| FAQ 3 | **What can a website learn from my IP?** Usually your approximate city/country, ISP, and network type. It does not reveal your name or exact address. |
| FAQ 4 | **What is the difference between IPv4 and IPv6?** IPv4 uses 32-bit addresses; IPv6 uses 128-bit addresses. Most modern networks support both, but not always at the same time. |

---

*End of document.*
