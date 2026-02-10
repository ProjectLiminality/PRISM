# PRISM Browser Automation Research: Puppeteer/Playwright Route

Research conducted 2026-02-10 as complement to platform-api-research.md.

## Executive Summary

Browser automation via Puppeteer/Playwright can bypass every API limitation: no developer portals, no approval processes, no monthly fees, no quota limits. The profile-based approach (using your real Chrome profile) makes automated uploads indistinguishable from manual ones. Combined with official APIs where they're strong, this gives PRISM full coverage across all platforms.

---

## The Profile-Based Approach

The key insight: don't run a faceless headless bot. Run your actual Chrome browser profile.

1. First launch: PRISM opens a real Chrome window
2. You log into each platform manually (handle 2FA, CAPTCHAs once)
3. PRISM saves the browser profile (`userDataDir`)
4. Every subsequent upload reuses your authenticated session
5. The platform sees a consistent "user" — same cookies, same fingerprint, same history

This works because:
- **Fingerprint consistency** — same browser profile across sessions
- **No cold start** — no login flow means no 2FA triggers, no CAPTCHAs
- **Real browser signals** — actual Chrome binary, not Chromium, so all internal APIs match
- **Session aging** — the profile accumulates browsing history and cache that make it more legitimate over time

Sessions typically last days to weeks if the fingerprint stays consistent.

---

## Anti-Detection State of the Art (2025-2026)

### Stealth Layers

**`puppeteer-extra-plugin-stealth`** (450k+ weekly npm downloads)
- Still useful as a baseline layer
- Patches `navigator.webdriver`, spoofs WebGL, masks automation signals
- No longer sufficient alone against enterprise anti-bot systems (Cloudflare, DataDome)
- Open-source nature means anti-bot vendors specifically target its patterns
- Good enough for social media uploads which have lighter detection than ticketing/scraping

**`rebrowser-patches`** (for Puppeteer and Playwright)
- Fixes the `Runtime.Enable` CDP leak — the primary way Cloudflare/DataDome detect automation
- Can be enabled/disabled on demand
- Latest version supports Puppeteer v24.8.1 and Playwright v1.52.0
- Currently undetectable by Cloudflare or DataDome in testing
- Source: https://github.com/rebrowser/rebrowser-patches

**`Patchright`** (Playwright fork)
- Source-level fork that fixes CDP leaks at the framework level
- Executes JavaScript in isolated execution contexts instead of main context
- Drop-in Playwright replacement (change one import line)
- Available for both Python and Node.js
- Current state-of-the-art for Playwright-based stealth
- Source: https://github.com/Kaliiiiiiiiii-Vinyzu/patchright

**`Nodriver`** (Python, successor to undetected-chromedriver)
- Abandons traditional WebDriver/CDP protocols entirely
- Uses direct async browser communication
- "CDP-minimal" approach avoids detection at the protocol level
- Represents the future direction of stealth automation
- Source: https://github.com/ultrafunkamsterdam/nodriver

### The Fundamental Shift

The field has moved from "API-level masking" (patching `navigator.webdriver`, spoofing WebGL) to "protocol-level avoidance" (not using detectable CDP commands at all, or using them in isolated contexts).

### Human-Like Behavior

- **`ghost-cursor`** — realistic mouse movements with bezier curves
- Randomized delays between actions (not uniform, gaussian distribution)
- Realistic typing speeds with variable intervals
- Scroll behavior that matches DOM loading patterns
- Rate limiting well below platform thresholds

---

## Existing Open-Source Tools

### Multi-Platform

**[social-poster](https://github.com/profullstack/social-poster)** (Node.js/Puppeteer)
- Most comprehensive multi-platform CLI tool
- Supports X/Twitter, TikTok, Pinterest, LinkedIn, Reddit, Facebook
- Handles text posts, link sharing, image uploads, video uploads
- Uses browser-based auth (no API restrictions)
- Does not currently support Rumble or YouTube

### Per Platform

| Platform | Tool | Language | Notes |
|----------|------|----------|-------|
| YouTube | [youtube_uploader_selenium](https://github.com/linouk23/youtube_uploader_selenium) | Python/Selenium | Mature, straightforward |
| YouTube | [Youtube-Video-Uploader-Automation](https://github.com/fineanmol/Youtube-Video-Uploader-Automation) | Node.js/Puppeteer | Upload + scheduling |
| YouTube | [ytb-up](https://pypi.org/project/ytb-up/) | Python | Firefox profiles, Selenium + Playwright |
| TikTok | [TikTokAutoUploader](https://github.com/haziq-exe/TikTokAutoUploader) | Python/Playwright | **Best in class.** Stealth plugins, scheduling, proxy support, multi-account, also on PyPI |
| TikTok | [tiktok-uploader](https://github.com/wkaisertexas/tiktok-uploader) | Python | Clean API |
| Instagram | [instauto](https://github.com/mifi/instauto) | Node.js/Puppeteer | Uses stealth plugin. Fragile — Instagram DOM changes frequently |
| Rumble | [Rumble-Automatic-video-uploader](https://github.com/FelixEdenborgh/Rumble-Automatic-video-uploader) | Python/Selenium | Simple, uploads from folder |
| X + Reddit | social-poster (above) | Node.js/Puppeteer | Part of multi-platform tool |

### MCP Integration

**[puppeteer-real-browser MCP server](https://github.com/withLinda/puppeteer-real-browser-mcp-server)** — Exposes browser automation capabilities to AI agents via MCP. This means AURYN could potentially drive uploads through MCP tools rather than hardcoded scripts, making the per-platform "grammar prompt" idea very concrete.

---

## Account Ban Risk Assessment

| Platform | Risk Level | Notes |
|----------|-----------|-------|
| Rumble | Lowest | Smaller platform, minimal detection |
| Reddit | Low-moderate | Legitimate bot ecosystem, less aggressive for posting |
| YouTube | Moderate | But official API is so good there's little reason to use Puppeteer |
| X | Moderate | Less aggressive for posting than engagement farming |
| TikTok | Moderate-high | Sophisticated detection, but existing tools work with stealth |
| Instagram | **Highest** | Meta deployed aggressive AI moderation in 2025, mass suspensions, most fragile DOM |

### Mitigation

- Use real Chrome profile (not Chromium)
- Non-headless mode preferred (or `xvfb` virtual display on Linux)
- Conservative rate limiting (a few uploads per day, not dozens per hour)
- Human-like delays and mouse movements
- Consistent IP address per platform
- Don't upload identical content to the same platform repeatedly

---

## Session Persistence

### Recommended: User Data Directory

```javascript
const browser = await puppeteer.launch({
  userDataDir: '/path/to/profile'
});
```

Persists everything: cookies, localStorage, sessionStorage, IndexedDB, cache. The browser launches as if you never closed it. This is what all successful social media automation tools use.

### Handling 2FA

1. Launch browser in **headed** (visible) mode for initial login
2. Complete 2FA manually
3. Save the session via `userDataDir`
4. All subsequent runs reuse the saved profile — no re-authentication
5. Re-authenticate only when session expires (days to weeks)

### Handling CAPTCHAs

- `puppeteer-real-browser` auto-clicks Cloudflare Turnstile CAPTCHAs
- Best strategy: avoid triggering CAPTCHAs through proper stealth + persistent sessions
- AI-based CAPTCHA solvers exist but shouldn't be needed with the profile approach

---

## Recommended PRISM Architecture

### Hybrid: API + Browser Automation

| Platform | Approach | Rationale |
|----------|----------|-----------|
| YouTube | Official API (`googleapis`) | Best-in-class API, no reason to hack it |
| Rumble | Official API (if token obtained), Puppeteer fallback | Simple API once you have access |
| TikTok | Puppeteer (Patchright + stealth) | Avoids months-long approval process |
| Instagram | Puppeteer (optional, highest risk) | Avoids Business account + Facebook Page requirement |
| X | Puppeteer | Avoids $200/month API fee (link suppression remains regardless) |
| Reddit | Puppeteer or link post via `snoowrap` | Avoids undocumented video upload endpoints |

### Adapter Interface

Each platform adapter implements the same interface regardless of whether it uses API or browser automation:

```typescript
interface PlatformAdapter {
  name: string;
  authenticate(): Promise<void>;       // API: OAuth flow / Browser: open login window
  upload(video: MediaFile, metadata: PlatformMetadata): Promise<PlatformUrl>;
  update(platformId: string, metadata: PlatformMetadata): Promise<void>;
  delete(platformId: string): Promise<void>;
  getStatus(platformId: string): Promise<UploadStatus>;
}
```

The consumer (AURYN / PRISM orchestrator) doesn't need to know whether an adapter uses `googleapis` or Puppeteer under the hood. Same interface, different plumbing.

### The AURYN + MCP Vision

With the `puppeteer-real-browser` MCP server pattern, AURYN could:

1. Read the platform grammar prompt (one prompt per platform describing its conventions)
2. Read the DreamNode's content and metadata
3. Drive a real browser via MCP tools to compose the upload
4. Adapt content on the fly (write description, select thumbnail, set metadata)
5. Handle per-platform differences through intelligence rather than hardcoded logic

This makes adding a new platform as simple as writing a new grammar prompt — no new adapter code needed. The browser automation becomes the universal interface, and AURYN's intelligence handles the adaptation.

---

## Recommended Stack

| Layer | Tool | Rationale |
|-------|------|-----------|
| Browser automation | Playwright + Patchright | Best stealth, drop-in replacement |
| Stealth baseline | `puppeteer-extra-plugin-stealth` | Foundation layer |
| Protocol patches | `rebrowser-patches` | Fixes CDP detection leak |
| Session persistence | `userDataDir` with real Chrome profile | Most reliable |
| Mouse simulation | `ghost-cursor` | Realistic bezier movements |
| YouTube API | `googleapis` npm | Official, no reason to hack |
| Multi-platform reference | `social-poster` | Starting point for browser adapters |
| TikTok reference | `TikTokAutoUploader` | Best existing implementation |

---

## Commercial Antidetect Browsers (Reference)

For completeness — these are purpose-built for managing multiple social media accounts:

- **Multilogin** (~$99+/month) — 10 years of fingerprint spoofing, built-in proxies, mobile emulation
- **GoLogin** (free tier available) — Auto-configures 53 fingerprint parameters, proxies in 100+ countries
- **AdsPower** — Similar feature set, popular in Asia

Not needed for PRISM's use case (single user, own accounts), but relevant if the system scales to managing many preservation mirrors across accounts.

---

## Sources

- [social-poster](https://github.com/profullstack/social-poster)
- [TikTokAutoUploader](https://github.com/haziq-exe/TikTokAutoUploader)
- [instauto](https://github.com/mifi/instauto)
- [Rumble-Automatic-video-uploader](https://github.com/FelixEdenborgh/Rumble-Automatic-video-uploader)
- [puppeteer-extra-plugin-stealth](https://www.npmjs.com/package/puppeteer-extra-plugin-stealth)
- [rebrowser-patches](https://github.com/rebrowser/rebrowser-patches)
- [Patchright](https://github.com/Kaliiiiiiiiii-Vinyzu/patchright)
- [Nodriver](https://github.com/ultrafunkamsterdam/nodriver)
- [puppeteer-real-browser](https://github.com/ZFC-Digital/puppeteer-real-browser)
- [puppeteer-real-browser MCP server](https://github.com/withLinda/puppeteer-real-browser-mcp-server)
- [ghost-cursor](https://github.com/Xetera/ghost-cursor)
- [Castle.io anti-detect evolution](https://blog.castle.io/from-puppeteer-stealth-to-nodriver-how-anti-detect-frameworks-evolved-to-evade-bot-detection/)
- [ZenRows Puppeteer stealth analysis](https://www.zenrows.com/blog/puppeteer-stealth)
- [BrightData puppeteer-real-browser guide](https://brightdata.com/blog/web-data/puppeteer-real-browser)
- [Browserless session management](https://www.browserless.io/blog/manage-sessions)
- [Browserbase auth guide](https://docs.browserbase.com/guides/authentication)
