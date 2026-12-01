# SEO Context: Hägvall Labs AB

Last verified: 2026-12-01. Every fact below is sourced from this repository or live production responses.

## Company and positioning

- **Legal entity:** Hägvall Labs AB, Swedish org. no. `559598-0110` (ISO 6523 `0007:5595980110`), Stockholm, Sweden (`src/routes/__root.tsx`, `public/llms.txt`).
- **Founder and operator:** Joel Hägvall, one-person company (`numberOfEmployees: 1`), first-person copy ("jag" / "I") across the site (`src/routes/__root.tsx`, `AGENTS.md`, `https://joelhagvall.com`).
- **Primary site:** `https://hagvall-labs.com` (Swedish default: `/`, `/maskera`, `/projekt`, `/om`, `/kontakt`, `/integritet`; English under `/en`: `/en`, `/en/maskera`, `/en/projects`, `/en/about`, `/en/contact`, `/en/privacy`) (`src/seo.ts`, `public/sitemap.xml`).
- **Stack and hosting:** TanStack Start + React 19 + Tailwind CSS v4, fully prerendered at build time (`scripts/build-static.ts`) and served from Cloudflare Workers (`worker/index.ts`, `wrangler.jsonc`). No cookies; Cloudflare Web Analytics manual beacon in production only (`src/routes/__root.tsx`, `src/components/PrivacyPage.tsx`).
- **Contact and conversion:** Direct email `work@joelhagvall.com` (`contactEmail` in `src/seo.ts`, temporary until `hello@hagvall-labs.com` is live). Primary consulting conversion: email -> free initial call -> paid technical feasibility study -> separately quoted pilot -> optional agreed maintenance (`src/i18n/sv.json`, `src/i18n/en.json`).

## Services and proofs

- **Core consulting offer:** Automating legacy business systems, closed web portals, and modern tools where ready-made integrations are missing, using custom adapters, reverse engineering within agreed access, APIs, MCP connectors, and AI for interpreting unstructured input (`src/i18n/sv.json`, `src/i18n/en.json`, `public/llms.txt`).
- **Published personal build proofs (`src/seo.ts`, `src/components/ProjectsPage.tsx`):**
  1. Legacy ASP.NET Web Forms booking portal to custom API and MCP tool (used in Eneo).
  2. Tillsyn Radar: collects and classifies supervisory decisions from Skolinspektionen, IVO, Arbetsmiljöverket, and IMY with an MCP server and deterministic personal-data gate.
  3. Read-only MCP connectors for Cambio Open Services (synthetic test patients) and Swedish AI platforms like Eneo.
  4. Local searchable document inbox with user-approved session sync and read-only MCP.
  5. Jarvis Panel (`https://github.com/joelhagvall/jarvis-panel`): local 7-inch ESPHome touchscreen and voice panel with Home Assistant integrations.
- **Engagement framing (consulting):** Free initial call, followed by a fixed-price technical feasibility study typically delivered in 3 to 5 business days as a written assessment of access, feasibility, risks and maintenance needs, then a separately quoted pilot (`src/i18n/sv.json`, `src/i18n/en.json`, `public/llms.txt`).

## Product: Maskera

- **Dedicated product site:** `https://maskera.dev` (sv) and `https://maskera.dev/en` (en); plan comparison at `https://maskera.dev/tjanster` and `https://maskera.dev/en/services` (`src/seo.ts`).
- **Contract boundary:** Prices and monthly AI quotas live exclusively on `maskera.dev` and are blocked from `hagvall-labs` copy by `test/contract.test.ts`. Live verification of `https://maskera.dev/tjanster` on 2026-12-01 confirmed raw HTML pricing (`0 kr`, `149 kr`, `249 kr`) is visible to `GPTBot`, `OAI-SearchBot`, `PerplexityBot`, and `ClaudeBot`.
- **Distribution and open artifacts (`src/seo.ts`, `src/i18n/maskera/sv.json`):**
  - Browser extension (Chrome, Edge, Firefox) for ChatGPT, Claude, Gemini, Copilot, Perplexity, Mistral.
  - Local proxy and MCP server for AI agents (Claude Code, Codex).
  - Open-source npm packages (`maskera` v0.15.0, `https://www.npmjs.com/package/maskera`, MIT license, `https://github.com/joelhagvall/maskera`).
  - Self-trained 68 MB Swedish NER model on Hugging Face (`https://huggingface.co/joelhagvall/maskera-sv-ner`) detecting names, places, organizations, street addresses, plus checksum rules for personnummer, samordningsnummer, organisationsnummer, phone, email, postal codes, apartment numbers, bankgiro, plusgiro, IBAN, card numbers, IP addresses, and links.

## Competitors (verified 2026-12-01)

Snapshots stored in `seo/competitors/`.

1. **DevCore (`devcore.se`, 732 sitemap URLs):** Swedish consultancy ranking for legacy/custom system integration in Stockholm with deep technology and service pages.
2. **Fiive (`fiive.se`, 121 sitemap URLs):** Swedish automation and AI consultancy with city landing pages (`/ai-konsult-stockholm`, `/automatisering-goteborg`), `/prisbenchmark`, and free templates (`/mallar/automatisering`, `/mallar/ai-policy`).
3. **NewSeed IT Solutions (`newseed.se`, 5 sub-sitemaps):** Swedish integration specialists targeting non-standard/legacy integrations.
4. **Avidentifiera (`avidentifiera.se`, 30 sitemap URLs):** Swedish GDPR anonymization/pseudonymization competitor for Maskera; ranks and gets cited in AI answers for `"maskera personuppgifter" AI ChatGPT Sverige` via 27+ Swedish compliance and architecture guides.
5. **Redactic (`redactic.eu`, HTTP 403 on sitemap fetch):** EU PII masking competitor cited in Swedish AI search answers for ChatGPT personal-data masking.

## Connected data sources and gaps

- **Connected:** Local repository, live site HTTP/HTML/Markdown inspection, Chrome headless viewport checks, Lighthouse + pa11y (`scripts/audit.sh`), `scripts/agent-checks.sh`, web search, competitor sitemap fetches.
- **Missing (unlocks real click/position/backlink math):** Google Search Console API/export (unlocks exact impressions, positions 8 to 20, and per-URL indexation status), Ahrefs or DataForSEO (unlocks monthly search volumes, KD, and clean referring domain gap), Cloudflare Web Analytics export (unlocks landing page traffic and conversions).
