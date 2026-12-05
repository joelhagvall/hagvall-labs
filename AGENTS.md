# Hägvall Labs

Bilingual marketing site for Hägvall Labs AB (hagvall-labs.com). Package manager: `bun` only.

## Commands and gates

- Per change: `bun run check` (`tsc --noEmit` + tests).
- Before pushing page, style, meta or layout changes, audit the production Worker:
  `bun run build && bun run serve:prod &` then `bash scripts/audit.sh` and `bash scripts/agent-checks.sh`.
- After a deploy that changes pages or the sitemap, run `bash scripts/google-sitemap.sh` on the Mac.

## Safety-exempt guardrails

- Never run `wrangler deploy` locally; deploy only via `.github/workflows/deploy.yml`.
- Never hand-edit `src/lighthouse-scores.json` or generated brand assets (`bun run build:brand`).
