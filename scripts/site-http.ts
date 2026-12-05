// HTTP behaviour of the production server, shared by the Cloudflare Worker
// (worker/index.ts) and the prerender step (scripts/build-static.ts):
// security headers, redirects, Markdown content negotiation and the
// hydration priority rewrite. Plain web APIs only, so it runs on Bun and on
// workerd alike.

// script-src/style-src need 'unsafe-inline': TanStack Start hydrates with
// inline scripts and the production CSS is an inline <style> tag. The
// Cloudflare Web Analytics beacon loads from static.cloudflareinsights.com
// and reports to cloudflareinsights.com (see __root.tsx).
export const securityHeaders: Record<string, string> = {
  'content-security-policy':
    "default-src 'self'; script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self' https://cloudflareinsights.com; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'strict-transport-security': 'max-age=63072000; includeSubDomains; preload',
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy':
    'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()',
  'cross-origin-opener-policy': 'same-origin',
  'cross-origin-resource-policy': 'same-origin',
}

export function withSecurityHeaders(headers: Headers): Headers {
  for (const [name, value] of Object.entries(securityHeaders)) {
    headers.set(name, value)
  }
  return headers
}

// Appends a field name to the Vary header without duplicating it.
export function addVary(headers: Headers, field: string) {
  const current = headers.get('vary')
  if (!current) {
    headers.set('vary', field)
    return
  }
  const fields = current.split(',').map((f) => f.trim().toLowerCase())
  if (fields.includes('*') || fields.includes(field.toLowerCase())) return
  headers.set('vary', `${current}, ${field}`)
}

// Content negotiation (acceptmarkdown.com): every page URL serves HTML by
// default and Markdown when the Accept header prefers text/markdown, with
// Vary: Accept so caches keep the two representations apart. An Accept
// header that rules out both (q=0, or only types we do not produce) gets a
// 406 listing what is available instead of the framework's 500.
export type Representation = 'html' | 'markdown'
const representations: Array<[Representation, string]> = [
  ['html', 'text/html'],
  ['markdown', 'text/markdown'],
]

type AcceptEntry = { type: string; subtype: string; q: number; index: number }

function parseAccept(accept: string): AcceptEntry[] {
  return accept
    .split(',')
    .map((part, index): AcceptEntry | null => {
      const [media, ...params] = part.trim().split(';')
      if (!media) return null
      const [type = '*', subtype = '*'] = media.trim().toLowerCase().split('/')
      let q = 1
      for (const param of params) {
        const [key, value] = param.split('=').map((s) => s.trim().toLowerCase())
        if (key === 'q') {
          const parsed = Number(value)
          q = Number.isFinite(parsed) ? Math.min(1, Math.max(0, parsed)) : 0
        }
      }
      return { type, subtype: subtype === '' ? '*' : subtype, q, index }
    })
    .filter((e): e is AcceptEntry => e !== null)
}

/** Picks the representation to serve, or null when nothing acceptable
    (406). Missing or empty Accept means no preference: HTML. */
export function negotiate(accept: string | null): Representation | null {
  if (accept === null || accept.trim() === '') return 'html'
  const entries = parseAccept(accept)
  if (entries.length === 0) return 'html'

  let best: { repr: Representation; q: number; specificity: number; index: number } | null = null
  for (const [repr, mediaType] of representations) {
    const [type, subtype] = mediaType.split('/')
    // Most specific matching entry wins for this media type (RFC 9110 12.5.1).
    let match: { q: number; specificity: number; index: number } | null = null
    for (const e of entries) {
      let specificity: number
      if (e.type === type && e.subtype === subtype) specificity = 3
      else if (e.type === type && e.subtype === '*') specificity = 2
      else if (e.type === '*' && e.subtype === '*') specificity = 1
      else continue
      if (!match || specificity > match.specificity) {
        match = { q: e.q, specificity, index: e.index }
      }
    }
    if (!match || match.q === 0) continue
    if (
      !best ||
      match.q > best.q ||
      (match.q === best.q && match.specificity > best.specificity) ||
      (match.q === best.q && match.specificity === best.specificity && match.index < best.index)
    ) {
      best = { repr, ...match }
    }
  }
  return best?.repr ?? null
}

export function notAcceptable(accept: string): Response {
  const body =
    'This resource is available as:\n' +
    representations.map(([, mediaType]) => `- ${mediaType}\n`).join('') +
    `\nYou requested: ${accept}\n`
  return new Response(body, {
    status: 406,
    headers: {
      'content-type': 'text/plain; charset=utf-8',
      vary: 'Accept',
      'cache-control': 'no-store',
    },
  })
}

export function pageLang(pathname: string): 'sv' | 'en' {
  return pathname === '/en' || pathname.startsWith('/en/') || pathname === '/en.md'
    ? 'en'
    : 'sv'
}

export function estimateMarkdownTokens(markdown: string): number {
  const bytes = new TextEncoder().encode(markdown).byteLength
  return Math.max(1, Math.ceil(bytes / 4))
}

const directMarkdownPath = /^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)*)\.md$/

/** Maps a direct .md page URL (llmstxt.org convention) to its prerendered
    _pages file and canonical HTML pathname, or null when not a valid page .md
    path. Never matches _pages, dotfiles or traversal segments. */
export function markdownEndpointFile(
  pathname: string,
): { file: string; canonicalPath: string } | null {
  if (!directMarkdownPath.test(pathname)) return null
  const stem = pathname.slice(1, -3)
  if (stem === 'index') return { file: 'index', canonicalPath: '/' }
  if (stem === 'en' || stem === 'en/index') return { file: 'en', canonicalPath: '/en' }
  return { file: stem, canonicalPath: `/${stem}` }
}

export const CONTENT_SIGNAL = 'search=yes, ai-input=yes, ai-train=yes'

export const localePathPairs: Record<string, { sv: string; en: string }> = {
  '/': { sv: '/', en: '/en' },
  '/en': { sv: '/', en: '/en' },
  '/system-utan-api': { sv: '/system-utan-api', en: '/en/systems-without-api' },
  '/en/systems-without-api': { sv: '/system-utan-api', en: '/en/systems-without-api' },
  '/mcp-integration': { sv: '/mcp-integration', en: '/en/mcp-integration' },
  '/en/mcp-integration': { sv: '/mcp-integration', en: '/en/mcp-integration' },
  '/verktyg/forstudie-koll': { sv: '/verktyg/forstudie-koll', en: '/en/tools/feasibility-check' },
  '/en/tools/feasibility-check': { sv: '/verktyg/forstudie-koll', en: '/en/tools/feasibility-check' },
  '/maskera': { sv: '/maskera', en: '/en/maskera' },
  '/en/maskera': { sv: '/maskera', en: '/en/maskera' },
  '/projekt': { sv: '/projekt', en: '/en/projects' },
  '/en/projects': { sv: '/projekt', en: '/en/projects' },
  '/om': { sv: '/om', en: '/en/about' },
  '/en/about': { sv: '/om', en: '/en/about' },
  '/kontakt': { sv: '/kontakt', en: '/en/contact' },
  '/en/contact': { sv: '/kontakt', en: '/en/contact' },
  '/integritet': { sv: '/integritet', en: '/en/privacy' },
  '/en/privacy': { sv: '/integritet', en: '/en/privacy' },
}

// Headers for the Markdown representation of a page (either via Accept
// content negotiation or via a direct .md endpoint).
export function markdownHeaders(
  site: string,
  pathname: string,
  opts?: { directMd?: boolean; tokens?: number; isNotFound?: boolean },
): Record<string, string> {
  const canonicalUrl = site + pathname
  const links = opts?.isNotFound
    ? [
        `<${site}/llms.txt>; rel="describedby"; type="text/plain"`,
        `<${site}/sitemap.xml>; rel="sitemap"; type="application/xml"`,
      ]
    : opts?.directMd
      ? [
          `<${canonicalUrl}>; rel="canonical"`,
          `<${canonicalUrl}>; rel="alternate"; type="text/html"`,
          `<${site}/llms.txt>; rel="describedby"; type="text/plain"`,
        ]
      : [
          `<${canonicalUrl}>; rel="canonical"; type="text/html"`,
          `<${canonicalUrl}>; rel="alternate"; type="text/html"`,
          `<${site}/llms.txt>; rel="describedby"; type="text/plain"`,
        ]
  const headers: Record<string, string> = {
    'content-type': 'text/markdown; charset=utf-8',
    'content-language': pageLang(pathname),
    link: links.join(', '),
    'cache-control': opts?.isNotFound ? 'no-store' : 'public, max-age=300',
  }
  if (!opts?.isNotFound) {
    headers['content-signal'] = CONTENT_SIGNAL
  }
  if (opts?.directMd) {
    headers['x-robots-tag'] = 'noindex, follow'
  } else {
    headers.vary = 'Accept'
  }
  if (opts?.tokens !== undefined) {
    headers['x-markdown-tokens'] = String(opts.tokens)
  }
  return headers
}

// Marks an HTML page response as one of two representations and advertises
// canonical, hreflang, Markdown alternate, llms.txt and sitemap discovery links.
export function markHtmlPage(
  headers: Headers,
  site: string,
  pathname: string,
  opts?: { isNotFound?: boolean },
) {
  headers.delete('content-length')
  headers.set('content-language', pageLang(pathname))
  addVary(headers, 'Accept')
  if (opts?.isNotFound) {
    headers.set('cache-control', 'no-store')
    headers.set('x-robots-tag', 'noindex, follow')
    headers.append('link', `<${site}/llms.txt>; rel="describedby"; type="text/plain"`)
    headers.append('link', `<${site}/sitemap.xml>; rel="sitemap"; type="application/xml"`)
    return
  }
  headers.set('content-signal', CONTENT_SIGNAL)
  const links = [
    `<${site + pathname}>; rel="canonical"`,
    `<${site + pathname}>; rel="alternate"; type="text/markdown"`,
  ]
  const pair = localePathPairs[pathname]
  if (pair) {
    links.push(
      `<${site + pair.sv}>; rel="alternate"; hreflang="sv"`,
      `<${site + pair.en}>; rel="alternate"; hreflang="en"`,
      `<${site + pair.sv}>; rel="alternate"; hreflang="x-default"`,
    )
  }
  links.push(
    `<${site}/llms.txt>; rel="describedby"; type="text/plain"`,
    `<${site}/sitemap.xml>; rel="sitemap"; type="application/xml"`,
  )
  headers.set('link', links.join(', '))
}

// Conventional English paths agents and people try by hand. Permanent
// redirects to the pages that carry the content (the site is bilingual with
// Swedish URLs by default, see pagePaths in src/seo.ts). /security.txt is
// the RFC 9116 legacy location for the real file under /.well-known/.
const aliases: Record<string, string> = {
  '/about': '/en/about',
  '/projects': '/en/projects',
  '/systems-without-api': '/en/systems-without-api',
  '/tools/feasibility-check': '/en/tools/feasibility-check',
  '/contact': '/en/contact',
  '/privacy': '/en/privacy',
  '/security.txt': '/.well-known/security.txt',
  '/.well-known/llms.txt': '/llms.txt',
}

function isSafeRelativeLocation(location: string): boolean {
  if (!location.startsWith('/')) return false
  if (location.startsWith('//') || location.startsWith('/\\')) return false
  if (/^\/(?:%2f|%5c)/i.test(location)) return false
  if (/[\r\n\0\\]/.test(location)) return false
  return true
}

function decodePathIteratively(pathname: string): string | null {
  let current = pathname
  for (let pass = 0; pass < 5; pass++) {
    let next: string
    try {
      next = decodeURIComponent(current)
    } catch {
      return null
    }
    if (next === current) break
    current = next
  }
  return current
}

function normalizePosixPath(raw: string): string {
  const unified = raw.replace(/\\/g, '/').replace(/\0/g, '')
  const segments: string[] = []
  for (const seg of unified.split('/')) {
    if (!seg || seg === '.') continue
    if (seg === '..') {
      segments.pop()
      continue
    }
    segments.push(seg)
  }
  return '/' + segments.join('/')
}

/** True when a request path must never be handed to the static ASSETS binding:
    internal /_pages/* prerender files (under any encoding, case, slash or
    dot-segment variant), root, malformed percent-encoding, null bytes, or
    path traversal segments. */
export function isBlockedAssetPath(pathname: string): boolean {
  if (pathname === '/' || pathname.includes('\0') || /%00/i.test(pathname)) return true
  if (pathname.startsWith('//') || pathname.includes('\\') || /%5c/i.test(pathname)) return true
  if (/%2f/i.test(pathname)) return true

  const decoded = decodePathIteratively(pathname)
  if (decoded === null || decoded.includes('\0')) return true

  const rawNorm = normalizePosixPath(pathname).toLowerCase()
  const decodedNorm = normalizePosixPath(decoded).toLowerCase()
  for (const candidate of [rawNorm, decodedNorm]) {
    if (
      candidate === '/_pages' ||
      candidate.startsWith('/_pages/') ||
      candidate === '/_headers' ||
      candidate === '/.assetsignore' ||
      candidate.split('/').includes('_pages')
    ) {
      return true
    }
  }

  if (/(?:^|\/)\.\.?(?:\/|$)/.test(decoded.replace(/\\/g, '/'))) return true
  return false
}

/** The permanent redirect for a page path, if any: the trust-anchor aliases,
    and trailing-slash variants to the canonical slashless URL (the router
    alone would answer with a temporary 307). Never emits a protocol-relative
    or external Location. */
export function permanentRedirect(url: URL): string | null {
  if (!isSafeRelativeLocation(url.pathname)) return null
  const pathname = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, '') || '/' : url.pathname
  if (!isSafeRelativeLocation(pathname)) return null
  const alias = aliases[pathname]
  if (alias) return alias
  if (pathname !== url.pathname) return pathname + url.search
  return null
}

/** Canonical apex redirect target for www.hagvall-labs.com requests,
    collapsing leading slashes so the path stays single-slash on the apex. */
export function apexRedirectUrl(site: string, url: URL): string {
  const canonicalPath = '/' + url.pathname.replace(/^\/+/, '')
  return site + canonicalPath + url.search
}

export function redirect(location: string): Response {
  return new Response(null, { status: 301, headers: { location } })
}

// The name a prerendered page is stored under in dist/client/_pages (see
// build-static.ts): / is index, /en/maskera is en/maskera.
export function pageFile(pathname: string): string {
  return pathname === '/' ? 'index' : pathname.slice(1)
}

// Every page is server-rendered, so the hydration JavaScript is not needed
// for the first paint. The framework preloads and loads it at high
// priority, which lets a fast connection run it before the first frame and
// makes Lighthouse's simulation count every chunk as render-blocking (about
// 150 ms of simulated FCP). Low priority tells the browser, and Lighthouse,
// that the document and the paint come first.
export function lowerHydrationPriority(html: string): string {
  return html
    .replaceAll('<link rel="modulepreload"', '<link rel="modulepreload" fetchpriority="low"')
    .replaceAll('<script type="module" async=""', '<script type="module" async="" fetchpriority="low"')
}
