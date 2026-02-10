# PRISM Universal Platform Adapter Research: Macro Recording, AI Agents, and Self-Healing

Research conducted 2026-02-10 as complement to platform-api-research.md and browser-automation-research.md.

## Executive Summary

The "teach once, automate forever" vision for PRISM is achievable through a four-layer architecture: deterministic replay (fast), self-healing selectors (resilient), AI agent fallback (adaptive), and proactive health monitoring (preventive). Existing open-source tools provide building blocks for each layer. The most important architectural insight: Stagehand (TypeScript, MIT) implements the hybrid cache-then-AI pattern natively, and Playwright codegen produces semantic locators resilient to minor UI changes.

---

## 1. Record-and-Replay Browser Automation

### Chrome DevTools Recorder

- **Built into Chrome** (available since Chrome 101)
- Captures user flows as JSON with multiple selector strategies per element: CSS, ARIA, XPath, text content
- Multi-selector fallback chain: if the first selector fails, the next is tried
- Programmatic replay via [`@puppeteer/replay`](https://github.com/puppeteer/replay)
- Export to Playwright via [`playwright-chrome-recorder`](https://github.com/AndrewUsher/playwright-chrome-recorder)
- Can also export directly as Puppeteer JavaScript

**Limitation**: Selectors are static — captured at recording time, not updated when UI changes.

### Playwright Codegen

- `npx playwright codegen <url>` opens browser + inspector showing generated code in real time
- Produces **semantic locators by default**: `getByRole()`, `getByText()`, `getByPlaceholder()`, `getByLabel()`
- Semantic locators are far more resilient than CSS selectors — they match how humans identify elements
- Supports viewport/device emulation for mobile recording
- Outputs TypeScript, JavaScript, Python, Java, C#
- MIT license, maintained by Microsoft

**Best foundation for PRISM's "teach once" recording.** Semantic locators survive minor UI reshuffles because button text changes less often than CSS class names.

### Ui.Vision RPA

- Open-source browser extension (Chrome, Edge, Firefox) — [GitHub: A9T9/RPA](https://github.com/A9T9/RPA)
- Record-and-replay with Selenium IDE compatibility
- Combines classic web automation with computer vision (image recognition) and OCR
- All processing local — no data leaves the machine
- **2025 update**: Added `aiComputerUse` command integrating Anthropic Computer Use directly into macros
- Demonstrates the hybrid pattern: deterministic selectors with AI vision fallback

### RecordReplay

- [GitHub: tomgallagher/RecordReplay](https://github.com/tomgallagher/RecordReplay)
- Records via CDP, generates unique CSS and XPath selectors
- Multi-framework output: Jest, Puppeteer, Selenium, Cypress
- Smaller community, less actively maintained

---

## 2. AI-Driven Browser Agents

The new wave: AI agents that operate browsers by understanding the UI visually or semantically, not following hardcoded selector paths.

### Browser Use

- **Python**, MIT license, 50,000+ GitHub stars
- **WebVoyager benchmark**: 89.1% (586 tasks)
- Works via simplified DOM view (not raw screenshots) — strips irrelevant elements, presents interactive elements with roles/text/context
- Supports any LLM with tool-use (Claude, GPT-4o, Gemini)
- ~20 browser steps per minute
- Also built "Open Operator" — open-source equivalent of OpenAI's deprecated Operator
- **Weakness**: Struggles with authentication, complex forms, file uploads — exactly what PRISM needs most
- Source: https://github.com/browser-use/browser-use

### Stagehand (Most Relevant to PRISM)

- **TypeScript** (Python SDK also available), MIT license, by Browserbase
- Most downloaded open-source AI browser automation framework
- **Has an MCP server** for LLM agents to control browsers
- **Implements the hybrid cache-then-AI pattern natively:**
  1. First run: LLM analyzes page, identifies target element, performs action
  2. Caches the successful action (selector, context, page state)
  3. Subsequent runs: replays cached action without LLM call — pure speed
  4. If cached selector fails: re-invokes AI, finds element again, caches new selector
- Uses Claude for high-level reasoning, GPT-4o/4o-mini for element identification
- Supports iframes and shadow-root (common in social media upload UIs)
- Source: https://github.com/browserbase/stagehand

**Stagehand's architecture is essentially the blueprint for PRISM's platform adapters.**

### Skyvern

- **Python**, open source (also managed cloud), funded ($2.7M seed)
- State-of-the-art on WebBench for RPA tasks
- Pure vision-LLM approach: takes screenshots, identifies elements visually, no selectors at any point
- Zero maintenance: define workflow in natural language, Skyvern figures out UI each time
- Trade-off: vision inference on every action = slower and costlier for repeated workflows
- Source: https://github.com/Skyvern-AI/skyvern

### Anthropic Computer Use

- API-based, reference implementation open source
- Available on Claude Sonnet 4.5, adopted by major companies
- Operates ANY application (not just browsers) — screenshots → analyze → act → repeat
- Most general-purpose but slowest for pure web automation
- Useful for initial "teaching" phase: demonstrate workflow, extract steps into deterministic script

### OpenAI Operator / CUA (Deprecated)

- Launched January 2025, deprecated July 2025, shut down August 31, 2025
- Replaced by "ChatGPT agent" (agent mode in ChatGPT)
- Benchmark: 87% WebVoyager — confirms open-source options are competitive or superior

### Benchmark Comparison

| Agent | WebVoyager | Architecture | Speed |
|-------|-----------|-------------|-------|
| Browser Use | 89.1% | DOM-based LLM | ~20 steps/min |
| Stagehand | N/A | Hybrid (cache + AI) | Fast (cached) to moderate (AI) |
| Skyvern | SotA WebBench | Vision-LLM | Moderate |
| Anthropic CU | N/A | Screenshot-based | Slow |
| Gemini 2.5 CU | Highest reported | Screenshot-based | Moderate |

**Critical caveat**: WebVoyager tests read-heavy tasks on 15 websites. Does NOT test file uploads, authentication, anti-bot evasion, or form-heavy workflows — all central to social media uploading. Real-world reliability for uploads is likely significantly lower.

---

## 3. Self-Healing UI Automation

### Healenium

- **Java** (wraps Selenium), open source — [GitHub: healenium/healenium](https://github.com/healenium/healenium)
- Actively maintained through December 2025
- Requires backend Docker container for locator history and ML processing

**How it heals:**
1. On successful runs, stores complete DOM context around each element (attributes, position, nearby text)
2. When `NoSuchElement` occurs, intercepts before test fails
3. Compares stored context against current DOM using ML similarity
4. Generates candidate locators ranked by confidence
5. Selects highest-confidence match, continues execution
6. Generates reports showing which locators were healed

**PRISM relevance**: The pattern is directly applicable but needs TypeScript/Playwright reimplementation.

### Testsigma

- **Java** backend, web UI — open source (Apache 2.0, Community Edition)
- Production-grade, funded company
- **Healer/Maintenance Agent**: AI-powered locator healing with fuzzy matching
- **Natural-language test steps**: "Click on the Upload button" — interpreted each time, inherently resilient
- Goes beyond healing to structural suggestions

### Mabl (Commercial Reference)

- Captures 35+ unique attributes per element during creation
- "Adaptive AI" understands semantic intent of interaction, not just selector
- Claims to eliminate 95% of test maintenance
- Key insight: effective self-healing requires capturing **semantic intent**, not just element attributes

### The Core Self-Healing Algorithm (Synthesized)

1. **Capture**: On success, record rich element fingerprint (CSS, XPath, ARIA role, visible text, placeholder, surrounding text, position, visual appearance)
2. **Detect**: Catch selector failure before it propagates
3. **Search**: Compare stored fingerprint against current DOM using weighted similarity (text/ARIA > CSS class/position)
4. **Heal**: Select highest-confidence match, execute, log the healing event
5. **Update**: Store new selector/fingerprint for future runs
6. **Alert**: If confidence below threshold, flag for human review

---

## 4. Electron/Obsidian as Browser Engine

### Puppeteer-Core with Electron via CDP

A well-documented, working pattern:

1. Launch Electron with `--remote-debugging-port=9222` to expose CDP WebSocket endpoint
2. `puppeteer-core` connects (no separate Chrome download needed — just the client library)
3. Full Puppeteer API access to Electron BrowserWindow content

**[`puppeteer-in-electron`](https://github.com/TrevorSundberg/puppeteer-in-electron)** simplifies associating BrowserWindow ↔ Puppeteer Page.

**Works**: clicking, navigation, typing, JS evaluation, DOM querying, screenshots.
**Doesn't work**: Network request interception (Electron limitation), some advanced CDP features.

### Playwright with Electron

Playwright has first-class Electron support via `electron.launch()` or CDP connection. Can interact with main process and renderer processes, handle multiple windows.

### Obsidian Plugin Capabilities

- Obsidian plugins are NOT sandboxed — full access to Electron APIs
- A plugin could spawn a new `BrowserWindow`, navigate to upload pages, automate interactions
- Could expose CDP endpoint for external Playwright/Puppeteer control
- Built-in **Web Viewer** plugin uses Chromium webviews
- [`obsidian-webviews`](https://github.com/Aeases/obsidian-webviews) plugin extends this further
- Obsidian uses Electron v39.2.6 (recent Chromium)
- 2025: Obsidian added CLI for external scripting and automation

**Practical recommendation**: For prototyping, using Obsidian's Electron as the browser engine is viable. For production, a standalone Electron wrapper or Playwright-managed Chromium is cleaner.

---

## 5. Community-Maintained UI Selectors

### Social-Poster

[`@profullstack/social-poster`](https://github.com/profullstack/social-poster) (Node.js/Puppeteer) has the most relevant selector maintenance system:

- **Auto-recording system**: captures and validates CSS selectors in real-time
- **Confidence scoring**: 0-100% reliability per selector, re-validated every 5 seconds during use
- **Visual feedback**: green (working) / red (broken) color coding
- Breakage detection is fast, but fix is still manual — contributor inspects new UI and updates selectors

### Dedicated Selector Databases

**None exist.** No open-source project maintains a standalone, community-curated selector database for social media platforms. Selectors are always embedded within specific automation tools.

This is partly because platforms actively obfuscate their DOM (randomized class names, dynamic IDs, shadow DOM) to break automation. A public selector database would be a target for more aggressive obfuscation.

### The Collective Intelligence Alternative

Rather than maintaining a static selector database, the more resilient approach is the one PRISM envisions: a distributed network where individual users maintain their own platform adapters, share updates through the DreamNode/Coherence Beacon system, and the social resonance filter ensures that only working, trusted updates propagate. This is more resilient than a centralized database because:

- No single point of failure (not one GitHub repo that platforms can monitor)
- Trust-based propagation (updates come from friends, not anonymous contributors)
- Distributed detection (10,000 PRISM instances detect UI changes faster than one maintainer)
- Human accountability (every update has provenance through the social graph)

---

## Recommended PRISM Architecture: Four-Layer Stack

### Layer 1: Deterministic Replay (Fast Path)

**Tool**: Playwright with semantic locators (from codegen recordings or hand-written)

Primary execution path. For each platform, PRISM maintains a script using `getByRole()`, `getByText()`, `getByLabel()`. Fast (no LLM calls), reliable when UI hasn't changed, human-readable. The "teach once" artifact.

### Layer 2: Self-Healing Selectors (Resilience)

**Pattern**: Healenium-style fingerprinting in TypeScript on Playwright

On success, records rich element fingerprint. On failure, searches current DOM for best match using weighted similarity. High-confidence heals proceed automatically; low-confidence escalates to Layer 3.

### Layer 3: AI Agent Fallback (Adaptation)

**Tool**: Stagehand (TypeScript, MIT, cache-then-AI pattern)

When Layers 1 and 2 both fail (major UI redesign), Stagehand uses LLM to analyze page and find element by understanding the task. Caches result for future runs — effectively "re-teaches" PRISM the new UI without human intervention.

### Layer 4: Health Monitoring (Prevention)

**Pattern**: Social-Poster's confidence scoring, adapted for PRISM

Background health checks validate selectors at configurable intervals. Proactively triggers healing before actual uploads fail. Transforms system from reactive to preventive.

### Summary

| Layer | Purpose | Tool/Pattern | LLM Cost |
|-------|---------|-------------|----------|
| 1. Deterministic | Fast, reliable replay | Playwright + semantic locators | None |
| 2. Self-Healing | Survive minor UI changes | Healenium-style fingerprinting | None |
| 3. AI Fallback | Survive major UI redesigns | Stagehand (cached AI) | Per-healing (then cached) |
| 4. Health Monitor | Proactive detection | Confidence scoring + validation | None |

Most runs: fast and free (Layer 1). Minor breakage: auto-healed without AI (Layer 2). Major breakage: AI heals once and caches (Layer 3). System monitors its own health (Layer 4). Human intervention only for changes so radical that even AI can't navigate — rare for standard upload flows.

---

## Sources

- [Chrome DevTools Recorder](https://developer.chrome.com/docs/devtools/recorder/)
- [@puppeteer/replay](https://github.com/puppeteer/replay)
- [playwright-chrome-recorder](https://github.com/AndrewUsher/playwright-chrome-recorder)
- [Playwright Codegen](https://playwright.dev/docs/codegen)
- [Ui.Vision RPA](https://ui.vision/) — [GitHub](https://github.com/A9T9/RPA)
- [Browser Use](https://github.com/browser-use/browser-use)
- [Stagehand](https://github.com/browserbase/stagehand)
- [Skyvern](https://github.com/Skyvern-AI/skyvern)
- [Anthropic Computer Use](https://docs.anthropic.com/en/docs/agents-and-tools/computer-use)
- [Healenium](https://github.com/healenium/healenium)
- [Testsigma](https://github.com/testsigmahq/testsigma)
- [social-poster](https://github.com/profullstack/social-poster)
- [puppeteer-in-electron](https://github.com/TrevorSundberg/puppeteer-in-electron)
- [obsidian-webviews](https://github.com/Aeases/obsidian-webviews)
- [Helicone: Browser Use vs Computer Use vs Operator](https://www.helicone.ai/blog/browser-use-vs-computer-use-vs-operator)
- [Skyvern WebBench](https://www.skyvern.com/blog/web-bench-a-new-way-to-compare-ai-browser-agents/)
