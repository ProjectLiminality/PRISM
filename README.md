![](PRISM.png)

# PRISM

A decentralized media publishing and preservation system. White light through a prism — one source of truth refracted across every platform.

## The Metaphor

A prism takes white light and refracts it into the full spectrum. PRISM takes a single canonical media file and distributes it across every platform — YouTube, Rumble, X, and whatever comes next. The colors of the rainbow are the platforms. The white light is the source of truth: the uncompressed file, held in a DreamNode, seeded through a torrent swarm.

The metaphor works in both directions:

- **Creator direction (white light → rainbow)**: You make a video. The DreamNode holds the uncompressed original via Git LFS. PRISM automatically mirrors it to every linked platform account. You focus on the white light; PRISM handles the refraction.

- **Preserver direction (rainbow → white light)**: You find an important video on YouTube that might be suppressed. You pull it back into the white light — download it, seed it through the torrent swarm, and from there PRISM can mirror it to every other platform where it doesn't yet exist.

## Why This Matters

### The Source of Truth Problem

Every streaming platform is doing conceptually the same thing: hosting video content for streaming. The only meaningful differences are ownership, censorship policy, reach, and user base. But none of them are the *source of truth* for a media file. They're all just colored light — reflections.

The torrent swarm is the only thing that deserves to be called the source of truth, because:

- **No compression artifacts**: YouTube compression can ruin brilliant visuals. The torrent swarm holds the original file in full quality. Watch a 3Blue1Brown animation as it was actually rendered, not as YouTube decided to compress it.
- **No single point of failure**: No platform can take it down. No hack, no corporate decision, no advertiser pressure.
- **No dependency**: You don't need an account, an algorithm's blessing, or a platform's continued existence.

### The Preservation Problem

Accurate collective memory is inconvenient for power brokers. The Internet Archive is a noble centralized attempt at preservation, but it can be hacked, pressured, and taken down. PRISM decentralizes that effort completely:

- The actual file is held by people who find it important enough to keep and seed
- Everyone who holds the DreamNode can stream it via torrent and mirror it to legacy platforms
- If 10,000 people hold a DreamNode and 500 seed it, that video is effectively immortal
- Thousands of InterBrain users can simultaneously mirror to their linked accounts across platforms — making suppression across all platforms practically impossible

### The Creator Liberation Problem

For creators, PRISM means:

- Focus entirely on the creative work (the white light)
- Let the system handle distribution to every platform
- Never be dependent on any single platform's reach, algorithm, or policies
- Your audience can always find the original quality version through the DreamNode
- YouTube becomes a hook — a discovery channel — not a dependency

### Strengthening Legacy Platforms

PRISM doesn't fight legacy platforms. It strengthens them. "Comfort" comes from *com-fortis* — together strong. By ensuring content exists across multiple platforms simultaneously, backed by an uncensorable torrent swarm, PRISM lends resilience to the entire media ecosystem. Every platform becomes more robust because none of them is a single point of failure.

## The Topology

The sovereignty gradient from local truth to global reach:

```
Local InterBrain (sovereign source of truth — the white light)
        │
        │  publish / seed
        ▼
GitHub Pages (canonical public presence — full DreamNode as static website)
        │
        │  descriptions link back
        ▼
Legacy Platforms (YouTube, Rumble, X, TikTok, Reddit — colored light)
```

Each layer is less sovereign but wider reach:

- **Local DreamNode**: The most canonical version. Your sovereign perspective on what this thing is. Full quality original via Git LFS, resolved locally but never on GitHub Pages (too expensive). This is where the torrent swarm seeds from.
- **GitHub Pages**: The canonical *public* version. A DreamSong-as-website — not just a static page but a custom UI that displays the DreamNode's content in whatever way makes sense. For video, this means the PRISM torrent player UI: torrent streaming, embedded legacy platform players for comparison, and the full DreamNode context. Universal — any modality can be displayed through a website, unlike constrained platforms that only accept video or only audio.
- **Legacy Platforms**: Maximum discovery, minimum sovereignty. Each platform gets content shaped for its grammar (full video on YouTube, clips on TikTok, discussion on Reddit). All descriptions point back to the GitHub Pages canonical site.

The vertical axis is sovereignty-to-broadcast. The horizontal axis at each layer is peer-to-peer: locally via Radicle collaboration, on GitHub Pages via the WebTorrent swarm (every viewer seeds to other viewers), on legacy platforms via each platform's own network effects.

## PRISM as Digital Spirit

PRISM is not an external service or a separate application. It's a sovereign DreamNode — a digital spirit with its own DreamTalk, its own explanations, its own agentic capacity, all self-contained.

### How PRISM Maps Into DreamNodes

When you want to publish a DreamNode:

1. **You click the PRISM button in the InterBrain** — the button's icon is PRISM's own DreamTalk symbol, pulled from the submodule (always current)
2. **AURYN weaves a DreamSong** — "this video is being published through PRISM" — with PRISM's DreamTalk and a brief justification for why this DreamNode is being published
3. **The DreamSong infers the submodule relationship** — PRISM clones into the DreamNode as a submodule
4. **PRISM executes from within the DreamNode** — publishes to GitHub Pages, uploads to platforms, starts hybrid seeding
5. **The published DreamNode on GitHub contains PRISM as a visible submodule** — meaning you share the *ability to publish* alongside the published content. The message carries its own medium.

To unpublish: AURYN removes the DreamSong reference, the submodule relationship dissolves, platforms are cleaned up. But git history preserves the fact that it was once published — nothing is truly lost.

### The DreamOS Pattern

This is how all InterBrain features work in DreamOS:

- The InterBrain ships with digital spirits (AURYN, PRISM, etc.) as submodules
- On install, each submodule is cloned as a sovereign DreamNode in your vault — flat, visible, indexed for semantic search, fully available
- The InterBrain UI inherits capabilities from its submodules: Ctrl+F pulls search ability from AURYN, the publish button pulls from PRISM
- But the InterBrain itself is just a DreamNode with a DreamSong that happens to be a GUI — Finder for DreamOS, not fundamentally different from any other DreamSong
- AURYN is the breath that animates all digital spirits, weaves them through DreamSongs, and orchestrates their interactions

The traditional rule that a codebase should only contain code directly used by that project is relaxed in DreamOS. A digital spirit carries everything — its explanation, its story, its DreamTalk, its agentic capacity, its source code — because the whole point is that you always get the entire thing. The knowledge travels with the instrument.

## How It Works

### The Media Player Component

PRISM's core visible form is a **UI component** — an embeddable media player. Not a website, not a page — an element. This distinction matters.

In the browser, there is no foundational difference between a full page and an embedded element. The DOM doesn't care if the player is the root of the page or nested three levels deep inside another DreamSong. The same component serves both roles:

- **As PRISM's own DreamSong** (standalone): The player IS the page. Full-screen, the media player is the direct child of the DOM root. This is how PRISM presents itself — a video about PRISM, playing in PRISM's own player, mirrored across platforms. Self-referential. The medium demonstrating itself.

- **Embedded in a video project's DreamSong**: A video project imports PRISM as a submodule. The project's custom GitHub Pages site pulls the player component via relative import from the submodule. The player becomes one element among others in the project's presentation — alongside text, context, related DreamNodes, whatever the creator wants.

This is how DreamSongs compose. A DreamSong can contain other DreamSongs. PRISM's DreamSong (the player) lives inside a video project's DreamSong (the website). The video project's DreamSong might live inside a larger portfolio's DreamSong. Each level is a living arrangement of symbols — nonlinear, interactive, recursive.

**The DreamTalk / DreamSong relationship crystallizes here:**

- **DreamTalk** = the thumbnail symbol. Static. Compressed essence. Used as a button face in the InterBrain, as a reference in DreamSong canvases, as the icon that represents PRISM everywhere it appears.
- **DreamSong** = the zoomed-in interactive experience. For PRISM, this is the media player itself — not documentation about the player, but the actual functional component. A living symbol system rather than a static description.

**The player's affordances:**

1. **Locally**: Plays the original uncompressed version directly off disk (Git LFS resolved)
2. **On GitHub Pages**: Torrent streaming via WebTorrent + embedded legacy platform players for comparison
3. **Platform carousel**: Cycle through the same video on YouTube, Rumble, X — see the quality difference and be drawn toward the torrent source
4. **Mirror management**: Shows all platforms where this content is mirrored, their status, and links back to this canonical view
5. **Account linking**: Connect your platform accounts — PRISM handles uploading and metadata

### The Hybrid Seeder Bridge

The critical infrastructure that makes torrent streaming reliable. **Implemented and working.**

**Two modes, one UI:**

- **Browser mode** (GitHub Pages visitors): Pure WebRTC via WebTorrent CDN. Seeds while watching, but only while the tab is open. Beautiful multiplier, but brittle as a foundation — if nobody is watching at 3am, zero browser seeders. No server required.
- **Bridge mode** (Electron desktop — Obsidian/InterBrain): PRISM's `bridge.js` runs a Node.js WebTorrent client with a local HTTP server. Speaks *both* protocols simultaneously: TCP/UDP BitTorrent (connects to traditional torrent clients like qBittorrent, Transmission, the full swarm of thousands of peers) *and* WebRTC (connects to browser peers on GitHub Pages). Browser viewers who stream from the GitHub Pages site are seeded by desktop InterBrain users — the desktops are the persistent bedrock, the browsers are the elastic multiplier.

**How bridge detection works:**

The `index.html` doesn't know in advance which mode it's in. On load, it sends a `prism-bridge-probe` postMessage to its parent window. If the parent is an InterBrain with the bridge running, it responds with `{ type: 'prism-bridge', port: N }` — the port of the local HTTP server. If no response comes within 300ms, the iframe falls back to browser WebTorrent. The UI is identical either way.

In bridge mode, the iframe uses standard HTTP requests to the local server: `POST /add` to submit a magnet link, `GET /status/:hash` to poll for readiness, `GET /stream/:hash` for video streaming with full HTTP range request support (seeking works natively).

**The dual-protocol trick:**

Electron has Chromium's WebRTC built in. Rather than requiring the `wrtc` npm module (native compilation headaches), `bridge.js` passes Chromium's own `RTCPeerConnection` to WebTorrent via `globalThis.WRTC`. Zero additional native dependencies — just `webtorrent@1.9.7` (CJS, compatible with Electron's `require()`). The result: one WebTorrent client that simultaneously connects to TCP/UDP peers (traditional BitTorrent swarm) and WebRTC peers (browser viewers). A desktop user watching a video in the InterBrain automatically seeds to everyone viewing the same video on GitHub Pages.

**Host app implementations:**

- **Electron** (Obsidian/InterBrain today): **Implemented.** The InterBrain detects `bridge.js` + `node_modules/webtorrent` inside a DreamNode, `require()`s the bridge, starts it, and relays the port to the iframe via postMessage. Works in both the circular card view and fullscreen mode. Opens with the view, closes with the view.
- **Tauri** (future DreamOS): Rust backend, no Node.js. Two paths: (1) native Rust BitTorrent library (e.g. `libtorrent` bindings) for fully in-process TCP/UDP, or (2) Tauri sidecar mechanism to bundle a standalone hybrid binary. Either way, same UX — the iframe's postMessage protocol is host-agnostic.

### The DreamNode Structure

Each media DreamNode contains:

- The Git LFS pointer to the full-quality original file (resolved locally, not on GitHub Pages)
- Torrent metadata for swarm streaming and seeding
- Platform links for every mirror (YouTube URL, Rumble URL, etc.)
- The DreamTalk image and full context (source files, explanations, related DreamNodes)
- PRISM as a submodule (when published) — carrying the player UI, the upload tooling, and its own story

### Agentic Mirroring

Each user manages their own accounts. PRISM stores your credentials/API keys and operates your accounts on your behalf. Nobody uploads to your account — you upload to your account, automated by PRISM.

The decentralized preservation angle: when you hold a DreamNode you care about, you can choose to mirror it to your own platforms. If 10,000 people hold a DreamNode and 500 choose to mirror it, that content exists on 500 YouTube accounts, 500 Rumble accounts — suppression across all platforms becomes practically impossible. But every mirror is a sovereign choice by someone using their own account.

**Spring Launch scope**: Your content, your accounts, automated upload with descriptions linking back to the GitHub Pages canonical site.

**Future scope**: Intelligent per-platform content adaptation. PRISM understands the *grammar* of each platform:
- YouTube gets the full video with rich description and chapter markers
- TikTok gets AI-selected highlight clips pointing back to the full version
- Reddit gets a discussion post with context
- Each platform gets content shaped for its nature, not just the same video resized

This becomes trivial with AI — one prompt per platform describing its grammar, plus the DreamNode's content and context. You can also provide explicit direction ("use this specific clip", "emphasize this angle") or let PRISM's intelligence handle it autonomously. The barrier to having a presence on every platform drops to zero: initial setup once, then PRISM handles everything.

### The Universal Adapter: Teach Once, Automate Forever

PRISM doesn't depend on official APIs alone. Where APIs exist and are good (YouTube), PRISM uses them. Where APIs are hostile, expensive, or nonexistent (TikTok's approval process, X's $200/month fee, any fringe platform), PRISM uses browser automation driven by recorded macros.

The "teach once" flow:

1. PRISM opens a browser window to the target platform
2. You perform the upload manually once while PRISM records (via Playwright codegen — producing semantic locators like "click the button labeled Upload", not brittle pixel coordinates)
3. PRISM generalizes the recording into a reusable macro — the platform's "grammar"
4. For subsequent uploads, PRISM replays the macro with new content
5. This works for any platform with a web UI — YouTube, Rumble, TikTok, some obscure video site nobody's heard of, anything

The four-layer resilience stack ensures macros don't break silently:

1. **Deterministic replay** (fast) — Playwright semantic locators, no AI needed, runs every time
2. **Self-healing selectors** (resilient) — when a locator fails, search the DOM for the element using stored fingerprints (ARIA role, visible text, surrounding context)
3. **AI fallback** (adaptive) — when self-healing fails (major UI redesign), an AI agent navigates the page by understanding the task, caches the result for next time
4. **Health monitoring** (preventive) — background checks validate selectors before uploads, detect breakage proactively

Most runs are fast and free (Layer 1). Minor UI changes heal automatically (Layer 2). Major redesigns invoke AI once and cache the fix (Layer 3). The system monitors its own health (Layer 4). Human intervention is rare.

### Collective Intelligence for Platform Maintenance

This is where PRISM meets the InterBrain's deepest value proposition: collective intelligence through trusted relationships.

**The problem**: Legacy platforms change their UIs. When YouTube moves a button or TikTok redesigns their upload page, every PRISM instance's macro breaks. AI can detect the change (screenshot delta, confidence score dropping). But reliably *operating* a changed UI is still expensive and error-prone for AI alone. For a human, it's trivial — 30 seconds to walk through the new upload flow.

**The solution**: Human-machine symbiosis through the social resonance filter.

1. **PRISM detects** — on every machine, background health checks notice when selector confidence drops. AI identifies the delta: "the upload button moved, the description field has a new layout."
2. **PRISM prompts** — if the delta is strong enough (not just rounded corners on a button), PRISM asks the human: "YouTube's upload flow changed. Can you show me once?"
3. **The human teaches** — 30-second macro recording. Trivial for a human, still exceedingly difficult and expensive for AI.
4. **PRISM commits** — the updated macro is committed to the PRISM DreamNode
5. **Coherence Beacon propagates** — everyone who holds PRISM receives the update through the social resonance filter
6. **Trust guarantees quality** — the update flows through deep relationships (friends, not strangers). Every update carries provenance through the social graph. You don't inject bad macros into your friend's PRISM because your reputation travels with the update.

This is fundamentally different from a centralized open-source repo where anonymous PRs update selectors. There:
- Platforms can monitor the repo and accelerate obfuscation
- Anonymous contributors have no accountability
- A single point of failure (the repo maintainer)

With PRISM's distributed model:
- No single target for platforms to monitor (10,000 instances, not one repo)
- Every update has social provenance (Alice recorded this, Bob verified it, Charlie propagated it)
- Distributed detection (the first PRISM instance to notice a change can heal it for everyone)
- If something breaks or is malicious, it stops at the first person who tests and rejects it

The humans provide intelligence that AI can't yet match (operating novel UIs), while the machines provide scale that humans can't match (monitoring thousands of platforms continuously). And the social resonance filter provides the trust layer that neither machines nor anonymous open-source communities can provide.

Over time, every human-recorded macro is implicitly a training example. The AI layer gets better at handling UI changes autonomously. The humans gradually teach themselves out of the loop — but the social trust layer remains as the verification backbone.

## The Vision

YouTube becomes a discovery layer. You find something interesting, but want to see how it *really* looks? Follow the link to the GitHub Pages site. Stream the uncompressed version via torrent. Navigate the full context. Clone the DreamNode into your InterBrain if it resonates.

For creators: one upload, infinite reach, zero dependency on any platform. The creative work is the white light; PRISM handles the refraction.

For preservers: pull anything worth keeping into the white light, mirror it from your own accounts, and it becomes immortal.

For everyone: a media ecosystem where the quality, availability, and permanence of content is determined by how much people care about it — not by which corporation controls the server.

## Research & Documentation

- **[Platform API Research](docs/platform-api-research.md)** — Comprehensive feasibility analysis of YouTube, Rumble, X, TikTok, Reddit, and Instagram APIs for automated video publishing. Covers auth flows, upload capabilities, link policies, rate limits, and credential storage.
- **[Browser Automation Research](docs/browser-automation-research.md)** — The Puppeteer/Playwright route: profile-based approach, anti-detection state of the art, existing open-source upload tools, account ban risk, session persistence, and the hybrid API + browser automation architecture.
- **[Universal Adapter Research](docs/universal-adapter-research.md)** — The "teach once, automate forever" architecture: macro recording (Playwright codegen, Chrome DevTools Recorder), AI browser agents (Stagehand, Browser Use, Skyvern), self-healing UI automation (Healenium pattern), Electron/Obsidian as browser engine, and the four-layer stack recommendation.

## Current State

PRISM is a self-contained DreamNode with a living UI (`index.html`) and a hybrid torrent bridge (`bridge.js`). No build step. Runs identically in a browser tab (GitHub Pages) or an Obsidian iframe (InterBrain), with the bridge activating automatically in Electron.

**What works now:**
- Dual-mode torrent engine: bridge (TCP/UDP + WebRTC) in Electron, browser WebTorrent (WebRTC only) on GitHub Pages
- Seamless bridge detection via postMessage — zero user-facing difference between modes
- Hybrid seeder bridge speaks both protocols simultaneously via Chromium's native WebRTC (`globalThis.WRTC`)
- HTTP range-request streaming in bridge mode (native seeking support)
- Custom video player with full controls (play/pause, seek, volume, fullscreen)
- State machine: EMPTY → LOADING → STREAMING → POST_PLAY
- Download progress overlay, peer count, speed display
- InterBrain integration: bridge auto-starts when PRISM's custom UI is shown (card view + fullscreen)

**File structure:**
```
PRISM/
├── index.html      # Self-contained UI — dual-mode player, pure black/white, zero external deps
├── bridge.js       # Node.js hybrid bridge — HTTP server + WebTorrent + globalThis.WRTC
├── package.json    # webtorrent@1.9.7 (CJS for Electron require())
├── PRISM.png       # DreamTalk symbol
├── README.md       # This file
└── node_modules/   # webtorrent + deps (npm install)
```

**What's next:**
- Auto-seeding of media files from held DreamNodes (background bridge, not just when UI is open)
- Platform mirroring via API + browser automation
- GitHub Pages publishing pipeline

## Test Magnet

Big Buck Bunny (public domain):
```
magnet:?xt=urn:btih:dd8255ecdc7ca55fb0bbf81323d87062db1f6d1c&dn=Big+Buck+Bunny&tr=udp%3A%2F%2Fexplodie.org%3A6969&tr=udp%3A%2F%2Ftracker.coppersurfer.tk%3A6969&tr=udp%3A%2F%2Ftracker.empire-js.us%3A1337&tr=udp%3A%2F%2Ftracker.leechers-paradise.org%3A6969&tr=udp%3A%2F%2Ftracker.opentrackr.org%3A1337&tr=wss%3A%2F%2Ftracker.btorrent.xyz&tr=wss%3A%2F%2Ftracker.fastcast.nz&tr=wss%3A%2F%2Ftracker.openwebtorrent.com
```

## Merge History

PRISM absorbed TorrentPlayer (2026-02-12). The streaming player that was TorrentPlayer's entire purpose is now PRISM's `index.html`. The original TypeScript/Vite/Node.js architecture was consolidated into a single self-contained HTML file using browser-side WebTorrent. See `merge-ancestry.json` for details.
