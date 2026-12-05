# Hägvall Labs (hagvall-labs.com)

Marketing site for **Hägvall Labs AB**, built with [TanStack Start](https://tanstack.com/start) (React 19) and Tailwind CSS v4.

## Development

```bash
bun install
bun run dev      # http://localhost:3000
bun run check    # typecheck + randomized test suite
bun run build    # production build + prerender (dist/client/_pages)
```

Production quality gates (run against the local production Worker, not the dev server):

```bash
bun run build
bun run serve:prod &
bash scripts/audit.sh         # Lighthouse Perf >= 95, SEO 100, A11y 100, pa11y 0 errors
bash scripts/agent-checks.sh  # Markdown negotiation, 404s, aliases, Schema.org, inline CSS ratchet
```

## Structure

Bilingual: Swedish (default) and English (`/en/*`), defined in `src/seo.ts` (`pagePaths`).

- `src/routes/__root.tsx`: document shell, header/footer/switcher, 404, global meta + Organization JSON-LD
- `src/components/`: shared bilingual page components and UI recipes (`ui.tsx`)
- `src/i18n/`: SV/EN copy bundles (`sv.json`/`en.json` plus per-page sub-bundles)
- `src/routes/`: thin per-language route wrappers calling `pageHead()`
- `worker/index.ts` + `scripts/site-http.ts` + `scripts/build-static.ts`: prerendered Cloudflare Worker with HTML/Markdown negotiation, direct `.md` endpoints, and `llms-full.txt`
- `public/llms.txt`, `public/robots.txt`, `public/sitemap.xml`: crawler and agent discovery files

## Hosting and analytics

Production runs on Cloudflare Workers with every page prerendered at build time; `.github/workflows/deploy.yml` ships a commit once CI passes. Visitor analytics uses cookie-free Cloudflare Web Analytics (7 days unsampled, 6 months aggregated).

See `AGENTS.md` for project conventions and quality gates.
