#!/bin/bash
# Agent-readiness & SEO gate for the production server (worker/index.ts):
# Markdown content negotiation per acceptmarkdown.com, direct .md URLs and
# /llms-full.txt per llmstxt.org, real 404s with noindex and a recoverable
# body, trust-anchor aliases, Content-Language, RFC 8288 Link headers, lean
# inlined CSS, and connected Schema.org JSON-LD across all 18 routes.
# Usage: bun run build && bun run serve:prod &  then  bash scripts/agent-checks.sh
set -u
BASE="${BASE:-http://localhost:4173}"
FAIL=0

pass() { echo "  ok   $1"; }
fail() { echo "  FAIL $1"; FAIL=1; }

# status_of <path> [curl args...]
status_of() { curl -s -o /dev/null -w '%{http_code}' "$@"; }
# header_of <name> <path> [curl args...]
header_of() {
  local name="$1"; shift
  curl -s -D - -o /dev/null "$@" | tr -d '\r' | awk -v n="$name" 'tolower($1)==tolower(n)":" {sub(/^[^:]*: */, ""); print}'
}

for path in / /en /system-utan-api /en/systems-without-api /mcp-integration /en/mcp-integration /verktyg/forstudie-koll /en/tools/feasibility-check /maskera /en/maskera /projekt /en/projects /kontakt /en/contact /integritet /en/privacy /om /en/about; do
  echo "== $path"
  expected_lang="sv"
  case "$path" in /en|/en/*) expected_lang="en" ;; esac

  ct=$(header_of content-type "$BASE$path" -H 'Accept: text/markdown')
  vary=$(header_of vary "$BASE$path" -H 'Accept: text/markdown')
  clang=$(header_of content-language "$BASE$path" -H 'Accept: text/markdown')
  tokens=$(header_of x-markdown-tokens "$BASE$path" -H 'Accept: text/markdown')
  body=$(curl -s -H 'Accept: text/markdown' "$BASE$path")
  case "$ct" in text/markdown*) pass "Accept: text/markdown -> $ct" ;; *) fail "Accept: text/markdown -> '$ct'" ;; esac
  case "$vary" in *Accept*) pass "Vary: $vary" ;; *) fail "Vary missing Accept (got '$vary')" ;; esac
  [ "$clang" = "$expected_lang" ] && pass "Markdown Content-Language: $clang" || fail "Markdown Content-Language '$clang' (want $expected_lang)"
  [ -n "$tokens" ] && [ "$tokens" -gt 0 ] 2>/dev/null && pass "x-markdown-tokens: $tokens" || fail "x-markdown-tokens missing or invalid ('$tokens')"
  case "$body" in *'# '*) pass "markdown body has a heading" ;; *) fail "markdown body has no heading" ;; esac
  [ "${#body}" -ge 500 ] && pass "markdown body ${#body} chars" || fail "markdown body only ${#body} chars"

  ct=$(header_of content-type "$BASE$path" -H 'Accept: text/html')
  vary=$(header_of vary "$BASE$path" -H 'Accept: text/html')
  clang=$(header_of content-language "$BASE$path" -H 'Accept: text/html')
  case "$ct" in text/html*) pass "Accept: text/html -> $ct" ;; *) fail "Accept: text/html -> '$ct'" ;; esac
  case "$vary" in *Accept*) pass "HTML Vary: $vary" ;; *) fail "HTML Vary missing Accept (got '$vary')" ;; esac
  [ "$clang" = "$expected_lang" ] && pass "HTML Content-Language: $clang" || fail "HTML Content-Language '$clang' (want $expected_lang)"

  md_path="${path}.md"
  [ "$path" = "/" ] && md_path="/index.md"
  md_code=$(status_of "$BASE$md_path")
  md_ct=$(header_of content-type "$BASE$md_path")
  md_robots=$(header_of x-robots-tag "$BASE$md_path")
  md_link=$(header_of link "$BASE$md_path")
  [ "$md_code" = 200 ] && pass "$md_path -> 200" || fail "$md_path -> $md_code"
  case "$md_ct" in text/markdown*) pass "$md_path content-type $md_ct" ;; *) fail "$md_path content-type '$md_ct'" ;; esac
  case "$md_robots" in *noindex*) pass "$md_path X-Robots-Tag: $md_robots" ;; *) fail "$md_path missing noindex (got '$md_robots')" ;; esac
  case "$md_link" in *'rel="canonical"'*) pass "$md_path Link rel=canonical" ;; *) fail "$md_path missing canonical Link (got '$md_link')" ;; esac
done

echo "== Accept edge cases on /"
ct=$(header_of content-type "$BASE/" -H 'Accept: text/markdown, text/html;q=0.8')
case "$ct" in text/markdown*) pass "q-values: markdown preferred -> markdown" ;; *) fail "q-values: expected markdown, got '$ct'" ;; esac
ct=$(header_of content-type "$BASE/" -H 'Accept: text/markdown;q=0, text/html')
case "$ct" in text/html*) pass "text/markdown;q=0 -> html" ;; *) fail "text/markdown;q=0 -> '$ct'" ;; esac
ct=$(header_of content-type "$BASE/" -H 'Accept: */*')
case "$ct" in text/html*) pass "*/* -> html (default)" ;; *) fail "*/* -> '$ct'" ;; esac
ct=$(header_of content-type "$BASE/" -H 'Accept: text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8')
case "$ct" in text/html*) pass "browser Accept -> html" ;; *) fail "browser Accept -> '$ct'" ;; esac
code=$(status_of "$BASE/" -H 'Accept: application/json')
[ "$code" = 406 ] && pass "Accept: application/json -> 406" || fail "Accept: application/json -> $code (want 406)"
code=$(status_of "$BASE/" -H 'Accept:')
[ "$code" = 200 ] && pass "no Accept header -> 200" || fail "no Accept header -> $code"

echo "== 404"
for path in /this-path-does-not-exist /en/this-path-does-not-exist; do
  code=$(status_of "$BASE$path")
  [ "$code" = 404 ] && pass "$path -> 404" || fail "$path -> $code (want 404)"
  code=$(status_of "$BASE$path" -H 'Accept: text/markdown')
  ct=$(header_of content-type "$BASE$path" -H 'Accept: text/markdown')
  body=$(curl -s -H 'Accept: text/markdown' "$BASE$path")
  [ "$code" = 404 ] && pass "markdown $path -> 404" || fail "markdown $path -> $code (want 404)"
  case "$ct" in text/markdown*) pass "markdown 404 content-type" ;; *) fail "markdown 404 content-type '$ct'" ;; esac
  case "$body" in *sitemap.xml*llms.txt*) pass "404 body points at sitemap.xml and llms.txt" ;; *) fail "404 body lacks sitemap/llms.txt links" ;; esac
  html=$(curl -s "$BASE$path")
  case "$html" in *'href="/sitemap.xml"'*'href="/llms.txt"'*) pass "HTML 404 links sitemap.xml and llms.txt" ;; *) fail "HTML 404 lacks sitemap/llms.txt links" ;; esac
  case "$html" in *'name="robots" content="noindex, follow"'*) pass "HTML 404 sets robots noindex" ;; *) fail "HTML 404 missing robots noindex" ;; esac
done

echo "== trust-anchor aliases"
for entry in "/about:/en/about" "/projects:/en/projects" "/systems-without-api:/en/systems-without-api" "/tools/feasibility-check:/en/tools/feasibility-check" "/contact:/en/contact" "/privacy:/en/privacy" "/security.txt:/.well-known/security.txt" "/.well-known/llms.txt:/llms.txt"; do
  path="${entry%%:*}"; target="${entry#*:}"
  code=$(status_of "$BASE$path")
  loc=$(header_of location "$BASE$path")
  [ "$code" = 301 ] && [ "$loc" = "$target" ] && pass "$path -> 301 $loc" || fail "$path -> $code $loc (want 301 $target)"
  final=$(curl -sL -o /dev/null -w '%{http_code}' "$BASE$path")
  [ "$final" = 200 ] && pass "$path follows to 200" || fail "$path follows to $final"
done

echo "== security.txt (RFC 9116)"
code=$(status_of "$BASE/.well-known/security.txt")
ct=$(header_of content-type "$BASE/.well-known/security.txt")
body=$(curl -s "$BASE/.well-known/security.txt")
[ "$code" = 200 ] && pass "/.well-known/security.txt -> 200 ($ct)" || fail "/.well-known/security.txt -> $code"
case "$ct" in text/plain*) pass "security.txt content-type" ;; *) fail "security.txt content-type '$ct'" ;; esac
case "$body" in *"Contact: mailto:"*) pass "security.txt has Contact" ;; *) fail "security.txt lacks Contact" ;; esac
case "$body" in *"Expires: "*) pass "security.txt has Expires" ;; *) fail "security.txt lacks Expires" ;; esac
case "$body" in *"Canonical: "*) pass "security.txt has Canonical" ;; *) fail "security.txt lacks Canonical" ;; esac

echo "== alternate representation and discovery links"
lnk=$(header_of link "$BASE/")
sig=$(header_of content-signal "$BASE/")
case "$lnk" in *'rel="canonical"'*) pass "HTML Link header advertises canonical" ;; *) fail "HTML Link header missing canonical (got '$lnk')" ;; esac
# The header canonical must equal the HTML <link rel="canonical">. Plain
# `wrangler dev` rewrites the route host to localhost in response headers,
# which splits them and drops Lighthouse SEO to 92: serve:prod passes
# --local-upstream so the local server answers exactly like production.
html_canon=$(curl -s "$BASE/" | grep -o '<link rel="canonical" href="[^"]*"' | sed 's/.*href="//; s/"$//')
case "$lnk" in *"<$html_canon>; rel=\"canonical\""*) pass "Link canonical matches HTML canonical ($html_canon)" ;; *) fail "Link canonical differs from HTML canonical '$html_canon' (got '$lnk')" ;; esac
case "$lnk" in *'type="text/markdown"'*) pass "HTML Link header advertises markdown" ;; *) fail "HTML Link header missing markdown alternate (got '$lnk')" ;; esac
case "$lnk" in *'hreflang="sv"'*'hreflang="en"'*'hreflang="x-default"'*) pass "HTML Link header advertises full reciprocal hreflang set" ;; *) fail "HTML Link header missing full reciprocal hreflang set (got '$lnk')" ;; esac
case "$lnk" in *llms.txt*'rel="describedby"'*) pass "HTML Link header advertises llms.txt" ;; *) fail "HTML Link header missing llms.txt describedby (got '$lnk')" ;; esac
case "$lnk" in *sitemap.xml*'rel="sitemap"'*) pass "HTML Link header advertises sitemap" ;; *) fail "HTML Link header missing sitemap (got '$lnk')" ;; esac
[ "$sig" = "search=yes, ai-input=yes, ai-train=yes" ] && pass "HTML Content-Signal header present" || fail "HTML Content-Signal missing or wrong ('$sig')"
lnk=$(header_of link "$BASE/" -H 'Accept: text/markdown')
md_sig=$(header_of content-signal "$BASE/" -H 'Accept: text/markdown')
case "$lnk" in *'type="text/html"'*) pass "Markdown Link header advertises html" ;; *) fail "Markdown Link header missing html alternate (got '$lnk')" ;; esac
[ "$md_sig" = "search=yes, ai-input=yes, ai-train=yes" ] && pass "Markdown Content-Signal header present" || fail "Markdown Content-Signal missing or wrong ('$md_sig')"
html=$(curl -s "$BASE/maskera")
case "$html" in *'type="text/markdown"'*) pass "HTML head has markdown alternate link" ;; *) fail "HTML head lacks markdown alternate link" ;; esac

echo "== Schema.org Knowledge Graph & CSS leanness"
home=$(curl -s "$BASE/")
case "$home" in *'"@type":"ContactPoint"'*'"contactType"'*) pass "contactPoint present" ;; *) fail "contactPoint missing" ;; esac
case "$home" in *'"@type":"PostalAddress"'*) pass "PostalAddress present" ;; *) fail "PostalAddress missing" ;; esac
case "$home" in *'"iso6523Code":"0007:5595980110"'*) pass "ISO 6523 Swedish org id present" ;; *) fail "ISO 6523 org id missing" ;; esac
case "$home" in *'"@id":"https://hagvall-labs.com/#founder"'*'"jobTitle"'*) pass "founder Person entity present" ;; *) fail "founder Person entity missing" ;; esac
case "$home" in *'"@type":"Service"'*) pass "Service entities present on home" ;; *) fail "Service entities missing on home" ;; esac
case "$home" in *'--tw-shadow:'*|*'--tw-ring-shadow:'*|*'--tw-backdrop-'*) fail "Tailwind @property shadow/ring/backdrop bloat leaked into inline CSS" ;; *) pass "inline CSS free of shadow/ring/backdrop @property bloat" ;; esac
css_bytes=$(printf '%s' "$home" | bun -e '
  const html = await new Response(Bun.stdin.stream()).text();
  const len = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].reduce((a, m) => a + m[1].length, 0);
  console.log(len);
  if (len === 0 || len > 28000) process.exit(1);
') && pass "inline CSS size ${css_bytes} B (<= 28000 B ratchet)" || fail "inline CSS size ${css_bytes} B (expected 1..28000 B)"

maskera=$(curl -s "$BASE/maskera")
case "$maskera" in *'"@type":"SoftwareApplication"'*'"softwareVersion"'*) pass "SoftwareApplication has softwareVersion" ;; *) fail "SoftwareApplication lacks softwareVersion" ;; esac
case "$maskera" in *'"@type":"SoftwareSourceCode"'*'"codeRepository"'*) pass "SoftwareSourceCode with codeRepository present" ;; *) fail "SoftwareSourceCode missing" ;; esac
case "$maskera" in *'"@type":"BreadcrumbList"'*) pass "Maskera BreadcrumbList present" ;; *) fail "Maskera BreadcrumbList missing" ;; esac

projekt=$(curl -s "$BASE/projekt")
case "$projekt" in *'"@type":"ItemList"'*'"numberOfItems":5'*) pass "Projects ItemList with 5 items present" ;; *) fail "Projects ItemList missing" ;; esac
projekt_md=$(curl -s "$BASE/projekt.md")
case "$projekt_md" in *'/projects/eneo-tvatt.webp'*'/projects/jarvis-panel.webp'*) pass "projekt.md preserves project screenshots" ;; *) fail "projekt.md missing project screenshots" ;; esac
home_md=$(curl -s "$BASE/index.md")
case "$home_md" in *'__VIEWSTATE'*'lediga_pass'*) pass "index.md preserves DemoStage markup" ;; *) fail "index.md missing DemoStage content" ;; esac

kontakt=$(curl -s "$BASE/kontakt")
case "$kontakt" in *'"@type":"FAQPage"'*) pass "Contact FAQPage present" ;; *) fail "Contact FAQPage missing" ;; esac

integritet=$(curl -s "$BASE/integritet")
case "$integritet" in *'"@type":"WebPage"'*'"dateModified"'*) pass "Privacy WebPage with dateModified present" ;; *) fail "Privacy WebPage missing" ;; esac

echo "== static discovery files"
ct=$(header_of content-type "$BASE/llms.txt")
code=$(status_of "$BASE/llms.txt")
llms_sig=$(header_of content-signal "$BASE/llms.txt")
llms_tok=$(header_of x-markdown-tokens "$BASE/llms.txt")
[ "$code" = 200 ] && pass "/llms.txt -> 200 ($ct)" || fail "/llms.txt -> $code"
case "$ct" in *charset=utf-8*) pass "/llms.txt declares charset=utf-8" ;; *) fail "/llms.txt missing charset=utf-8 ('$ct')" ;; esac
[ "$llms_sig" = "search=yes, ai-input=yes, ai-train=yes" ] && pass "/llms.txt Content-Signal header" || fail "/llms.txt Content-Signal missing ('$llms_sig')"
[ -n "$llms_tok" ] && [ "$llms_tok" -gt 0 ] 2>/dev/null && pass "/llms.txt x-markdown-tokens: $llms_tok" || fail "/llms.txt x-markdown-tokens missing ('$llms_tok')"
full_code=$(status_of "$BASE/llms-full.txt")
full_robots=$(header_of x-robots-tag "$BASE/llms-full.txt")
full_sig=$(header_of content-signal "$BASE/llms-full.txt")
full_tok=$(header_of x-markdown-tokens "$BASE/llms-full.txt")
full_body=$(curl -s "$BASE/llms-full.txt")
[ "$full_code" = 200 ] && pass "/llms-full.txt -> 200 (${#full_body} chars)" || fail "/llms-full.txt -> $full_code"
case "$full_robots" in *noindex*) pass "/llms-full.txt X-Robots-Tag: $full_robots" ;; *) fail "/llms-full.txt missing noindex (got '$full_robots')" ;; esac
[ "$full_sig" = "search=yes, ai-input=yes, ai-train=yes" ] && pass "/llms-full.txt Content-Signal header" || fail "/llms-full.txt Content-Signal missing ('$full_sig')"
[ -n "$full_tok" ] && [ "$full_tok" -gt 0 ] 2>/dev/null && pass "/llms-full.txt x-markdown-tokens: $full_tok" || fail "/llms-full.txt x-markdown-tokens missing ('$full_tok')"
case "$full_body" in *'Swedish Pages'*'English Pages'*) pass "/llms-full.txt includes both Swedish and English pages" ;; *) fail "/llms-full.txt missing bilingual sections" ;; esac
code=$(status_of "$BASE/sitemap.xml")
[ "$code" = 200 ] && pass "/sitemap.xml -> 200" || fail "/sitemap.xml -> $code"

exit $FAIL
