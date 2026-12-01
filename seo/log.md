# SEO Log: hagvall-labs.com

- 2026-12-01 | Setup + Roast fixes (uncommitted in working tree):
  - Fixed non-image `<figure>` handling in `scripts/html-to-markdown.ts` so `DemoStage` renders completely in `/index.md`, `/en.md`, and `/llms-full.txt` (`https://hagvall-labs.com/`, `https://hagvall-labs.com/en`).
  - Fixed HTTP `Link` hreflang headers in `scripts/site-http.ts` to emit full reciprocal `sv`, `en`, and `x-default` alternates on all 12 HTML routes.
  - Added full `#founder` `Person` node to `aboutJsonLd` and `url` to `homeJsonLd` `Service` nodes in `src/seo.ts`; added `Joel Hägvall` to `/om` and `/en/about` `<title>`.
  - Improved contextual internal links in `src/components/ContactPage.tsx` and `src/components/ProjectsPage.tsx` so `/maskera`, `/projekt`, `/om` (and `/en/*`) all have >= 3 inbound body links (nav/footer excluded).
  - Removed dead `.container` Tailwind trigger from `src/components/ui.tsx` comment and updated `lastmod` in `public/sitemap.xml` for modified routes.
  - Shipped free no-signup interactive feasibility check tool `/verktyg/forstudie-koll` and `/en/tools/feasibility-check` (`src/lib/feasibility.ts`, `src/components/FeasibilityCheckPage.tsx`, `src/i18n/feasibility/`, `WebApplication` JSON-LD, unit tests in `test/feasibility.test.ts`, 3+ contextual inbound links, sitemap, `llms.txt`, CI/audit matrix, and social drafts in `seo/social/forstudie-koll.md`).
  - Shipped bilingual commercial landing page `/mcp-integration` and `/en/mcp-integration` (`src/components/McpIntegrationPage.tsx`, `src/i18n/mcp/`, `Service` + `FAQPage` + `BreadcrumbList` JSON-LD, 3+ contextual inbound links, sitemap, `llms.txt`, CI/audit matrix, and social drafts in `seo/social/mcp-integration.md`).
  - Added fixed-price, 3 to 5 business day written feasibility study framing to `/`, `/kontakt`, `/system-utan-api` (SV + EN), `Service` JSON-LD, and `public/llms.txt`.
  - Shipped bilingual commercial landing page `/system-utan-api` and `/en/systems-without-api` (`src/components/SystemsWithoutApiPage.tsx`, `src/i18n/systems/`, `Service` + `FAQPage` + `BreadcrumbList` JSON-LD, 3+ contextual inbound links, sitemap, `llms.txt`, CI/audit matrix, and social drafts in `seo/social/system-utan-api.md`).
  - Created persistent `seo/` state (`roast-roadmap.md`, `context.md`, `keyword-map.csv`, `backlog.md`, `ai-prompts.md`, `directories.md`, `competitors/`, `reports/2026-12-01.md`).
