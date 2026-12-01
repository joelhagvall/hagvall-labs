#!/usr/bin/env bash
# Resubmits the sitemap in Google Search Console (Google retired its sitemap
# ping, and Search Console's API needs OAuth this repo does not hold). Runs
# in Joel's logged-in Safari on the Mac, so it is a local step after a
# Deploy, next to the IndexNow step the Deploy workflow runs itself.
#
#   bash scripts/google-sitemap.sh
#
# Opens the Sitemaps page of the domain property in a new Safari tab, submits
# the sitemap URL and prints Search Console's confirmation. Exits non-zero
# when the page has no sitemap field (signed out, or another account).
set -euo pipefail

sitemap="https://hagvall-labs.com/sitemap.xml"
page="https://search.google.com/search-console/sitemaps?resource_id=sc-domain%3Ahagvall-labs.com"
js="$(mktemp -t google-sitemap).js"
trap 'rm -f "$js"' EXIT

run_js() {
  osascript -e 'on run argv' \
    -e 'tell application "Safari" to do JavaScript (read POSIX file (item 1 of argv) as «class utf8») in current tab of front window' \
    -e 'end run' "$js"
}

osascript -e "tell application \"Safari\" to tell front window to set current tab to (make new tab with properties {URL:\"$page\"})" >/dev/null

# Wait for Search Console's single-page app to render the sitemap field.
cat >"$js" <<'EOF'
String(!!document.querySelector('input[aria-label*="sitemap" i], input[placeholder*="sitemap" i]'))
EOF
for _ in $(seq 1 20); do
  [[ $(run_js) == true ]] && break
  sleep 1
done

cat >"$js" <<EOF
(() => {
  const input = document.querySelector('input[aria-label*="sitemap" i], input[placeholder*="sitemap" i]');
  if (!input) return 'no sitemap field: is Safari signed in to Search Console?';
  input.focus();
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, '$sitemap');
  input.dispatchEvent(new Event('input', { bubbles: true }));
  const submit = [...document.querySelectorAll('[role=button],button')]
    .find((b) => b.innerText.trim().toLowerCase() === 'submit');
  if (!submit) return 'no submit button';
  submit.click();
  return 'clicked';
})()
EOF
result="$(run_js)"
if [[ $result != clicked ]]; then
  echo "Search Console: $result" >&2
  exit 1
fi

cat >"$js" <<'EOF'
document.body.innerText.includes('Sitemap submitted successfully') ? 'ok' : ''
EOF
for _ in $(seq 1 15); do
  if [[ $(run_js) == ok ]]; then
    echo "Search Console: $sitemap submitted"
    exit 0
  fi
  sleep 1
done
echo "Search Console: no confirmation for $sitemap" >&2
exit 1
