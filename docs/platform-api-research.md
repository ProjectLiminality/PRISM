# PRISM Platform Research: Agentic Mirroring Feasibility

Research conducted 2026-02-10 for Spring Launch roadmap.

## Executive Summary

Automated multi-platform video publishing is feasible but uneven. YouTube has the most mature API. Rumble is simple once you get access. TikTok and Instagram have official APIs but with significant approval gates. X/Twitter is expensive and actively hostile to external links. Reddit relies on undocumented endpoints. No fully open-source, self-hosted, multi-platform video uploader exists.

---

## 1. YouTube (YouTube Data API v3)

**Feasibility: EXCELLENT**

- **API**: Full-featured `videos.insert` endpoint. Gold standard for video upload automation.
- **Auth**: OAuth 2.0 via Google Cloud project. `googleapis` npm package handles everything.
- **Upload**: Up to 128 GB / 12 hours. Full metadata: title, description, tags, category, privacy, custom thumbnail, playlist assignment.
- **Links in descriptions**: Fully supported. GitHub Pages links work without issue. No algorithmic suppression.
- **Management**: Full CRUD — update metadata (`videos.update`), delete (`videos.delete`), read status/analytics.
- **Quotas**: 10,000 units/day default. Upload costs 1,600 units = ~6 uploads/day. Quota increase available by application.
- **Library**: [`googleapis`](https://www.npmjs.com/package/googleapis) (official), [`youtube-video-api`](https://www.npmjs.com/package/youtube-video-api) (simplified wrapper).

**Gotchas**: Custom thumbnails require phone-verified account. When updating, omitted fields get deleted (must re-send all fields).

---

## 2. Rumble

**Feasibility: MODERATE**

- **API**: Minimal upload API at `https://rumble.com/api/simple-upload.php`. Sparse documentation on [Rumble's GitBook](https://help.rumble.com/Rumble-Upload-API.html).
- **Auth**: 40-character access token. **Must email `bd@rumble.com` to obtain one.** No self-service developer portal.
- **Upload**: Multipart form-data POST. Metadata: title, description, license_type, channel_id, thumbnail, closed captions. No tags field.
- **Links in descriptions**: Fully supported. No suppression. Rumble is permissive.
- **Management**: Limited post-upload management via API. Dashboard-based analytics.
- **Library**: No official SDK. Simple HTTP POST — any client (`axios`, `node-fetch`) works.

**Gotchas**: Manual approval for API token is the biggest blocker. Limited management after upload.

---

## 3. X / Twitter

**Feasibility: MODERATE-to-POOR**

- **API**: X API v2 media upload endpoints (introduced Jan 2025). OAuth 2.0 with PKCE.
- **Pricing** (critical):
  - Free: ~500 posts/month, 17 media uploads/day
  - Basic: $200/month, 50,000 posts/month
  - Pro: $5,000/month, full access
- **Upload**: Chunked upload via `POST /2/media/upload`. Non-Premium: 512 MB / 2m20s max. Premium: 16 GB / 4 hours.
- **Links in posts**: **SEVERE SUPPRESSION.** Non-Premium accounts posting links receive near-zero engagement. GitHub Pages links would be algorithmically invisible.
- **Management**: Delete via API. Limited editing (Premium only). Analytics available.
- **Library**: [`twitter-api-v2`](https://www.npmjs.com/package/twitter-api-v2) (community, well-maintained).

**Gotchas**: $200+/month minimum for reasonable use. Link suppression directly undermines PRISM's core purpose. Workaround: native video + link in reply/bio.

---

## 4. TikTok (Content Posting API)

**Feasibility: MODERATE**

- **API**: [Content Posting API](https://developers.tiktok.com/products/content-posting-api/) — direct post and draft modes.
- **Auth**: OAuth 2.0. Requires TikTok Developer account + approved app.
- **Approval process**: Heavy — requires real website with Privacy Policy/ToS, sandbox testing, manual TikTok review. **All uploads are private until app is verified.**
- **Upload**: Local file or URL pull. ~500 MB max. 10-minute API cap (platform supports longer). 15 posts/day limit.
- **Links in captions**: **Not clickable.** Plain text only. Bio link requires 1,000+ followers (personal) or business account.
- **Management**: Check status via API. No update. **No delete via API.**
- **Library**: No official SDK. Standard HTTP clients.

**Gotchas**: Slow approval process. Can't delete via API. No clickable links. 9:16 aspect ratio required.

---

## 5. Reddit

**Feasibility: POOR-to-MODERATE**

- **API**: Video upload uses **undocumented** `media/asset.json` endpoint (S3 presigned URL flow). Official API only documents text/link posts.
- **Auth**: OAuth 2.0 via [reddit.com/prefs/apps](https://www.reddit.com/prefs/apps). "Installed app" type for desktop.
- **Upload**: POST to undocumented endpoint → receive S3 URL → upload file → submit post. 1 GB / 15 min max. MP4 H.264 only.
- **Links**: Clickable in post body and comments. No algorithmic suppression but aggressive anti-spam systems.
- **Management**: Can edit post body. Cannot change title. Can delete. Limited analytics.
- **Library**: [`snoowrap`](https://www.npmjs.com/package/snoowrap) for text/link posts. **Does not support native video upload.** Manual S3 flow required.

**Gotchas**: Undocumented endpoint could change without notice. Anti-spam systems aggressive against automated cross-posting. Better for link posts than native video.

---

## 6. Instagram (Graph API)

**Feasibility: MODERATE**

- **API**: [Instagram Graph API](https://developers.facebook.com/docs/instagram-api/) — Reels publishing via two-step container flow.
- **Auth**: OAuth 2.0 via Facebook/Meta. Requires Meta Developer account + Facebook App. **Account must be Business or Creator linked to a Facebook Page.** Tokens expire: short-lived ~1 hour, long-lived 60 days.
- **Upload**: Two-step: create media container with `video_url` → publish container. **Video must be hosted at a public URL** (no local file upload). 90-second Reel cap. 9:16 recommended.
- **Links in captions**: **Not clickable.** Plain text only. Bio links (up to 5) are the only clickable option.
- **Management**: Read metadata/insights. Update/delete not clearly supported via public API.
- **Library**: No official SDK. Standard HTTP clients. Unofficial [`instagram-private-api`](https://www.npmjs.com/package/instagram-private-api) exists but risky (against ToS).

**Gotchas**: Business/Creator account + Facebook Page required. Must host video at public URL first. 90-second cap. Meta approval is slow.

---

## Link Policy Summary

| Platform | Clickable? | Suppressed? | PRISM-friendly? |
|----------|-----------|-------------|-----------------|
| YouTube | Yes | No | Perfect |
| Rumble | Yes | No | Perfect |
| X | Yes | **Severely** | Poor |
| TikTok | No (plain text) | N/A | Okay |
| Reddit | Yes (in comments) | No (spam risk) | Risky |
| Instagram | No (plain text) | N/A | Okay |

YouTube and Rumble are the only platforms where a GitHub Pages link in the description will be both clickable and not penalized.

---

## Credential Storage (Desktop App)

For the InterBrain (Electron):
- **Electron `safeStorage` API** — encrypts data at rest using OS-level encryption (macOS Keychain under the hood). No native module compilation needed.
- **`electron-store`** with `safeStorage` encryption for token persistence.

For AURYN (Node.js CLI):
- **`keytar`** — native module accessing macOS Keychain / Windows Credential Vault / Linux Secret Service.

Best practices:
- Store refresh tokens encrypted at rest
- Never store tokens in plain text
- Implement automatic token refresh
- Clear expired tokens promptly

---

## Existing Cross-Posting Tools

| Tool | Type | Platforms | Price | Open Source? |
|------|------|-----------|-------|-------------|
| [Upload-Post](https://www.npmjs.com/package/upload-post) | SaaS API + npm | 10+ including TikTok, Instagram, YouTube, Reddit, X | Free: 10/mo, Paid: $16+/mo | MIT client |
| [Ayrshare](https://www.ayrshare.com/) | SaaS API | 15+ platforms | Video: $149+/mo | Open source client |
| Buffer / Hootsuite | SaaS | Major platforms | Various | No |

No fully open-source, self-hosted, multi-platform video uploader exists. PRISM would need to integrate each platform's API directly.

---

## Architectural Recommendations

### Tier 1: Build First (Spring Launch)
1. **YouTube** — Best API, full CRUD, clickable links, `googleapis` npm package
2. **Rumble** — Simple HTTP POST once you have the token, clickable links

### Tier 2: Build Second
3. **TikTok** — Start approval process early (takes time). Plan AI clip generation for short-form content
4. **Instagram** — Business account setup + public video hosting requirement

### Tier 3: Consider Later
5. **X** — Only if willing to pay $200+/month. Use "link in reply" workaround for suppression
6. **Reddit** — Link posts rather than native video. Be careful with anti-spam

### Platform Adapter Architecture
Each platform should be a separate adapter module with a shared interface:
- `upload(video, metadata) → platformUrl`
- `update(platformId, metadata) → void`
- `delete(platformId) → void`
- `getStatus(platformId) → status`
- `authenticate() → credentials`

One prompt per platform describing its grammar for AI-powered content adaptation.

---

## Sources

- [YouTube Data API v3 Documentation](https://developers.google.com/youtube/v3/docs)
- [YouTube Quota Calculator](https://developers.google.com/youtube/v3/determine_quota_cost)
- [YouTube External Links Policy](https://support.google.com/youtube/answer/9054257)
- [Rumble Upload API](https://help.rumble.com/Rumble-Upload-API.html)
- [Rumble Platform API](https://help.rumble.com/Rumble-Platform-API.html)
- [X API v2 Media Upload](https://devcommunity.x.com/t/announcing-media-upload-endpoints-in-the-x-api-v2/234175)
- [X API Pricing 2025](https://twitterapi.io/blog/twitter-api-pricing-2025)
- [X Link Suppression Analysis](https://www.socialmediatoday.com/news/x-limiting-the-reach-some-links-mentions-posts/690980/)
- [TikTok Content Posting API](https://developers.tiktok.com/products/content-posting-api/)
- [TikTok Developer Guidelines](https://developers.tiktok.com/doc/our-guidelines-developer-guidelines)
- [Reddit API Pre-Approval 2025](https://replydaddy.com/blog/reddit-api-pre-approval-2025-personal-projects-crackdown)
- [Instagram Graph API Guide 2026](https://elfsight.com/blog/instagram-graph-api-complete-developer-guide-for-2026/)
- [OAuth2 Best Practices (Google)](https://developers.google.com/identity/protocols/oauth2/resources/best-practices)
- [Token Storage Best Practices (Auth0)](https://auth0.com/docs/secure/security-guidance/data-security/token-storage)
- [Keytar npm Package](https://www.npmjs.com/package/keytar)
- [Electron safeStorage](https://freek.dev/2103-replacing-keytar-with-electrons-safestorage-in-ray)
