import { describe, expect, it } from 'bun:test'

import { decodeEntities, htmlToMarkdown } from '../scripts/html-to-markdown'
import {
  apexRedirectUrl,
  isBlockedAssetPath,
  permanentRedirect,
  securityHeaders,
} from '../scripts/site-http'
import worker from '../worker/index'

const SITE = 'https://hagvall-labs.com'

function createRng(seed: number) {
  let state = seed >>> 0
  const next = (): number => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const int = (min: number, max: number): number => min + Math.floor(next() * (max - min + 1))
  const pick = <T>(items: readonly T[]): T => items[int(0, items.length - 1)] as T
  const chance = (p: number): boolean => next() < p
  return { next, int, pick, chance }
}

const INTERNAL_PAGE_SENTINEL = 'INTERNAL_PRERENDERED_PAGE_SENTINEL'
const INTERNAL_HEADERS_SENTINEL = 'INTERNAL_HEADERS_FILE_SENTINEL'

function normalizeAssetLookup(pathname: string): string {
  let decoded = pathname
  for (let i = 0; i < 4; i++) {
    try {
      const next = decodeURIComponent(decoded)
      if (next === decoded) break
      decoded = next
    } catch {
      break
    }
  }
  const parts: string[] = []
  for (const seg of decoded.replace(/\\/g, '/').replace(/\0/g, '').split('/')) {
    if (!seg || seg === '.') continue
    if (seg === '..') {
      parts.pop()
      continue
    }
    parts.push(seg)
  }
  return '/' + parts.join('/').toLowerCase()
}

function createAdversarialAssetsEnv(options: { drop404?: boolean } = {}) {
  const files = new Map<string, { body: string; contentType: string }>([
    ['/_pages/index.html', { body: `<html><main><h1>Hem</h1><!-- ${INTERNAL_PAGE_SENTINEL} --></main></html>`, contentType: 'text/html; charset=utf-8' }],
    ['/_pages/index.md', { body: `# Hem\n\n${INTERNAL_PAGE_SENTINEL}\n`, contentType: 'text/markdown; charset=utf-8' }],
    ['/_pages/maskera.html', { body: `<html><main><h1>Maskera</h1><!-- ${INTERNAL_PAGE_SENTINEL} --></main></html>`, contentType: 'text/html; charset=utf-8' }],
    ['/_pages/maskera.md', { body: `# Maskera\n\n${INTERNAL_PAGE_SENTINEL}\n`, contentType: 'text/markdown; charset=utf-8' }],
    ['/_pages/en.html', { body: `<html><main><h1>Home</h1><!-- ${INTERNAL_PAGE_SENTINEL} --></main></html>`, contentType: 'text/html; charset=utf-8' }],
    ['/_pages/en.md', { body: `# Home\n\n${INTERNAL_PAGE_SENTINEL}\n`, contentType: 'text/markdown; charset=utf-8' }],
    ['/_pages/en/about.html', { body: `<html><main><h1>About</h1><!-- ${INTERNAL_PAGE_SENTINEL} --></main></html>`, contentType: 'text/html; charset=utf-8' }],
    ['/_pages/en/about.md', { body: `# About\n\n${INTERNAL_PAGE_SENTINEL}\n`, contentType: 'text/markdown; charset=utf-8' }],
    ['/_headers', { body: INTERNAL_HEADERS_SENTINEL, contentType: 'text/plain; charset=utf-8' }],
    ['/.assetsignore', { body: '.DS_Store\n', contentType: 'text/plain; charset=utf-8' }],
    ['/robots.txt', { body: 'User-agent: *\nAllow: /\n', contentType: 'text/plain; charset=utf-8' }],
    ['/llms.txt', { body: '# Hagvall Labs\n', contentType: 'text/plain; charset=utf-8' }],
    ['/sitemap.xml', { body: '<urlset></urlset>\n', contentType: 'application/xml; charset=utf-8' }],
    ['/.well-known/security.txt', { body: 'Contact: mailto:work@joelhagvall.com\n', contentType: 'text/plain; charset=utf-8' }],
  ])

  if (!options.drop404) {
    files.set('/_pages/404.html', {
      body: '<html><main><h1>404 SV</h1><a href="/sitemap.xml">sitemap</a></main></html>',
      contentType: 'text/html; charset=utf-8',
    })
    files.set('/_pages/404.md', {
      body: '# 404 SV\n\n/sitemap.xml /llms.txt\n',
      contentType: 'text/markdown; charset=utf-8',
    })
    files.set('/_pages/en/404.html', {
      body: '<html><main><h1>404 EN</h1><a href="/sitemap.xml">sitemap</a></main></html>',
      contentType: 'text/html; charset=utf-8',
    })
    files.set('/_pages/en/404.md', {
      body: '# 404 EN\n\n/sitemap.xml /llms.txt\n',
      contentType: 'text/markdown; charset=utf-8',
    })
  }

  const fetchedRawPaths: string[] = []

  // Maximally permissive asset binding: decodes percent-encoding, resolves dot-segments,
  // collapses slashes, and matches case-insensitively to prove the Worker guard blocks escapes itself.
  const env = {
    ASSETS: {
      async fetch(request: Request): Promise<Response> {
        const u = new URL(request.url)
        fetchedRawPaths.push(u.pathname)
        const normalized = normalizeAssetLookup(u.pathname)
        const hit = files.get(normalized)
        if (!hit) return new Response('Not found', { status: 404 })
        return new Response(hit.body, {
          status: 200,
          headers: { 'content-type': hit.contentType },
        })
      },
    },
  }

  return { env, fetchedRawPaths }
}

function assertAllSecurityHeaders(res: Response, context: string) {
  for (const [name, expected] of Object.entries(securityHeaders)) {
    expect(res.headers.get(name), `${context}: missing or altered header ${name}`).toBe(expected)
  }
  const csp = res.headers.get('content-security-policy') ?? ''
  expect(csp, `${context}: CSP missing frame-ancestors`).toContain("frame-ancestors 'none'")
}

function assertSafeRedirectLocation(location: string, context: string) {
  expect(location.length, `${context}: empty Location`).toBeGreaterThan(0)
  expect(location.startsWith('//'), `${context}: protocol-relative Location ${location}`).toBe(false)
  expect(location.startsWith('/\\'), `${context}: backslash-relative Location ${location}`).toBe(false)
  expect(/^\/(?:%2f|%5c)/i.test(location), `${context}: encoded-slash Location ${location}`).toBe(false)
  expect(/[\r\n\0]/.test(location), `${context}: control chars in Location`).toBe(false)
  const resolved = new URL(location, SITE)
  expect(resolved.origin, `${context}: external redirect to ${resolved.href}`).toBe(SITE)
}

describe('hagvall-labs adversarial Worker, HTTP, and HTML-to-Markdown security fuzz suite', () => {
  it('blocks open redirects across 800 randomized hostile URLs and multi-hop www redirects', async () => {
    const rng = createRng(0x3036a001)
    const { env } = createAdversarialAssetsEnv()

    const hosts = ['https://hagvall-labs.com', 'https://www.hagvall-labs.com']
    const evilHosts = ['evil.com', 'attacker.example', 'hagvall-labs.com.evil.com', '127.0.0.1', '[::1]']
    const prefixes = [
      '//',
      '///',
      '////',
      '/\\',
      '/\\/',
      '/%2f/',
      '/%2F/',
      '/%5c/',
      '/%5C/',
      '/%2f%2f',
      '/%5c%5c',
      '/@',
      '/about',
      '/maskera',
      '/en/about',
    ]
    const suffixes = ['', '/', '//', '///', '/path/', '/path//', '?next=https://evil.com', '/?u=//evil.com']

    for (let i = 0; i < 800; i++) {
      const base = rng.pick(hosts)
      const prefix = rng.pick(prefixes)
      const evil = rng.pick(evilHosts)
      const suffix = rng.pick(suffixes)
      const rawPath = prefix.startsWith('/about') || prefix.startsWith('/maskera') || prefix.startsWith('/en/')
        ? `${prefix}${suffix}`
        : `${prefix}${evil}${suffix}`

      const urlStr = `${base}${rawPath}`
      let parsed: URL
      try {
        parsed = new URL(urlStr)
      } catch {
        continue
      }

      const directLoc = permanentRedirect(parsed)
      if (directLoc !== null) {
        assertSafeRedirectLocation(directLoc, `case #${i} permanentRedirect(${urlStr})`)
      }

      const res = await worker.fetch(new Request(parsed.href, { method: 'GET' }), env)
      assertAllSecurityHeaders(res, `case #${i} ${urlStr}`)

      if (res.status >= 300 && res.status < 400) {
        const loc = res.headers.get('location')
        expect(loc, `case #${i} ${urlStr}: redirect without Location`).not.toBeNull()
        assertSafeRedirectLocation(loc as string, `case #${i} worker(${urlStr})`)

        // Follow hop 2 to prove www -> apex -> trailing-slash never opens a second-hop redirect.
        const hop2Url = new URL(loc as string, SITE)
        expect(hop2Url.origin).toBe(SITE)
        const res2 = await worker.fetch(new Request(hop2Url.href, { method: 'GET' }), env)
        assertAllSecurityHeaders(res2, `case #${i} hop2(${hop2Url.href})`)
        if (res2.status >= 300 && res2.status < 400) {
          const loc2 = res2.headers.get('location')
          expect(loc2).not.toBeNull()
          assertSafeRedirectLocation(loc2 as string, `case #${i} hop2(${hop2Url.href})`)
        }
      }
    }
  })

  it('prevents _pages and internal asset boundary escapes across 800 randomized traversal and encoding attacks', async () => {
    const rng = createRng(0x3036b002)

    const pageTargets = [
      'index.html',
      'index.md',
      'maskera.html',
      'maskera.md',
      'en.html',
      'en/about.html',
      '404.html',
      '404.md',
      'en/404.html',
    ]
    const pageDirVariants = [
      '_pages',
      '_PAGES',
      '_Pages',
      '%5fpages',
      '%5Fpages',
      '%255fpages',
      '_p%61ges',
      '_%70ages',
      '_%70%61%67%65%73',
      '%5f%70%61%67%65%73',
      '_pages%00',
    ]
    const slashVariants = ['/', '//', '///', '/%2e/', '/foo/../', '/foo/%2e%2e/', '/%2e%2e/', '/%5c', '/%2f']
    const midSlashVariants = ['/', '//', '%2f', '%2F', '%252f', '%5c', '/./', '/x/../']

    for (let i = 0; i < 800; i++) {
      const { env } = createAdversarialAssetsEnv()
      let candidatePath: string
      if (i % 15 === 0) {
        candidatePath = rng.pick(['/_pages', '/_pages/', '/_PAGES', '/%5fpages', '/_headers', '/.assetsignore'])
      } else {
        const lead = rng.pick(slashVariants)
        const dir = rng.pick(pageDirVariants)
        const sep = rng.pick(midSlashVariants)
        const target = rng.pick(pageTargets)
        const tail = rng.chance(0.15) ? rng.pick(['%00', '%ZZ', '?raw=1']) : ''
        candidatePath = `${lead}${dir}${sep}${target}${tail}`
      }

      const reqUrl = new URL(`${SITE}${candidatePath}`)
      expect(isBlockedAssetPath(reqUrl.pathname), `case #${i} should block ${reqUrl.pathname}`).toBe(true)

      const res = await worker.fetch(
        new Request(reqUrl.href, {
          method: 'GET',
          headers: { accept: rng.pick(['text/html', 'text/markdown', '*/*']) },
        }),
        env,
      )
      assertAllSecurityHeaders(res, `case #${i} escape ${candidatePath}`)
      expect(res.status, `case #${i} ${candidatePath} must never return 200`).not.toBe(200)
      const body = await res.text()
      expect(body, `case #${i} ${candidatePath} leaked prerendered page`).not.toContain(INTERNAL_PAGE_SENTINEL)
      expect(body, `case #${i} ${candidatePath} leaked _headers`).not.toContain(INTERNAL_HEADERS_SENTINEL)
    }

    // Positive control: legitimate public static assets must remain reachable.
    const { env } = createAdversarialAssetsEnv()
    for (const staticPath of ['/robots.txt', '/llms.txt', '/sitemap.xml', '/.well-known/security.txt']) {
      expect(isBlockedAssetPath(staticPath), `${staticPath} must stay allowed`).toBe(false)
      const res = await worker.fetch(new Request(`${SITE}${staticPath}`), env)
      expect(res.status, `${staticPath} should serve 200`).toBe(200)
      assertAllSecurityHeaders(res, `static ${staticPath}`)
    }
  })

  it('preserves every security header and Vary: Accept across 600 randomized requests covering all status codes', async () => {
    const rng = createRng(0x3036c003)
    const seenStatuses = new Set<number>()
    let saw200Html = false
    let saw200Md = false
    let sawFallback404 = false

    const scenarios = [
      'html-200',
      'md-200',
      'static-200',
      'redirect-www-301',
      'redirect-alias-301',
      'redirect-slash-301',
      'not-found-404',
      'not-found-fallback-404',
      'method-405',
      'not-acceptable-406',
    ] as const

    for (let i = 0; i < 600; i++) {
      const scenario = scenarios[i % scenarios.length]!
      const method =
        scenario === 'method-405'
          ? rng.pick(['POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'])
          : rng.pick(['GET', 'HEAD'])
      const { env } = createAdversarialAssetsEnv({
        drop404: scenario === 'not-found-fallback-404',
      })

      let url = SITE + '/'
      let accept: string | null = null

      switch (scenario) {
        case 'html-200':
          url = SITE + rng.pick(['/', '/maskera', '/en', '/en/about'])
          accept = rng.pick([null, 'text/html', '*/*', 'text/html, text/markdown;q=0.5'])
          break
        case 'md-200':
          url = SITE + rng.pick(['/', '/maskera', '/en', '/en/about'])
          accept = rng.pick(['text/markdown', 'text/markdown, text/html;q=0.8', 'text/markdown;q=1, */*;q=0.1'])
          break
        case 'static-200':
          url = SITE + rng.pick(['/robots.txt', '/llms.txt', '/sitemap.xml', '/.well-known/security.txt'])
          accept = rng.pick([null, '*/*', 'text/plain'])
          break
        case 'redirect-www-301':
          url = 'https://www.hagvall-labs.com' + rng.pick(['/', '/maskera', '/en/about?ref=test'])
          break
        case 'redirect-alias-301':
          url = SITE + rng.pick(['/about', '/projects', '/contact', '/privacy', '/security.txt'])
          break
        case 'redirect-slash-301':
          url = SITE + rng.pick(['/maskera/', '/en/about/', '/en/?lang=en'])
          break
        case 'not-found-404':
        case 'not-found-fallback-404':
          url = SITE + rng.pick(['/missing-page', '/en/missing-page', '/does/not/exist'])
          accept = rng.pick([null, 'text/html', 'text/markdown'])
          break
        case 'method-405':
          url = SITE + rng.pick(['/', '/maskera', '/robots.txt', '/about'])
          break
        case 'not-acceptable-406':
          url = SITE + rng.pick(['/', '/maskera', '/en'])
          accept = rng.pick(['application/json', 'image/png', 'text/html;q=0, text/markdown;q=0'])
          break
      }

      const headers = new Headers()
      if (accept !== null) headers.set('accept', accept)

      const res = await worker.fetch(new Request(url, { method, headers }), env)
      seenStatuses.add(res.status)
      assertAllSecurityHeaders(res, `case #${i} ${scenario} ${method} ${url}`)

      if (method === 'HEAD') {
        expect(await res.text(), `case #${i} HEAD must have empty body`).toBe('')
      }

      if (scenario === 'html-200') {
        expect(res.status).toBe(200)
        expect(res.headers.get('content-type')).toContain('text/html')
        expect(res.headers.get('vary')).toContain('Accept')
        saw200Html = true
      } else if (scenario === 'md-200') {
        expect(res.status).toBe(200)
        expect(res.headers.get('content-type')).toContain('text/markdown')
        expect(res.headers.get('vary')).toContain('Accept')
        saw200Md = true
      } else if (scenario === 'static-200') {
        expect(res.status).toBe(200)
      } else if (scenario.startsWith('redirect-')) {
        expect(res.status).toBe(301)
        assertSafeRedirectLocation(res.headers.get('location') ?? '', `case #${i} ${scenario}`)
      } else if (scenario === 'not-found-404') {
        expect(res.status).toBe(404)
        expect(res.headers.get('vary')).toContain('Accept')
      } else if (scenario === 'not-found-fallback-404') {
        expect(res.status).toBe(404)
        expect(res.headers.get('vary')).toContain('Accept')
        sawFallback404 = true
      } else if (scenario === 'method-405') {
        expect(res.status).toBe(405)
        expect(res.headers.get('allow')).toBe('GET, HEAD')
      } else if (scenario === 'not-acceptable-406') {
        expect(res.status).toBe(406)
        expect(res.headers.get('vary')).toContain('Accept')
      }
    }

    expect(seenStatuses.has(200)).toBe(true)
    expect(seenStatuses.has(301)).toBe(true)
    expect(seenStatuses.has(404)).toBe(true)
    expect(seenStatuses.has(405)).toBe(true)
    expect(seenStatuses.has(406)).toBe(true)
    expect(saw200Html).toBe(true)
    expect(saw200Md).toBe(true)
    expect(sawFallback404).toBe(true)
  })

  it('strips script, style, svg, button, and aria-hidden text across 800 hostile HTML documents without crashing', () => {
    const rng = createRng(0x3036d004)

    const swedishPhrases = [
      'Hägvall Labs bygger robusta integrationer.',
      'Åsa och Örjan granskar ärenden i Göteborg.',
      'Kunduppgifter stannar lokalt utan molnberoende.',
      'Säkerhet på riktigt: öppna källor och spårbara tester.',
    ]
    const hostileEntities = [
      '&amp;',
      '&lt;',
      '&gt;',
      '&mdash;',
      '&ndash;',
      '&rsquo;',
      '&#99999999;',
      '&#x110000;',
      '&#xD800;',
      '&#xDFFF;',
      '&#0;',
      '&#x00;',
      '&#229;',
      '&#xF6;',
    ]

    for (let i = 0; i < 800; i++) {
      const secretPrefix = `LEAK_MARKER_${i}_`
      const sScript = `${secretPrefix}SCRIPT`
      const sStyle = `${secretPrefix}STYLE`
      const sSvg = `${secretPrefix}SVG`
      const sBtn = `${secretPrefix}BUTTON`
      const sAria = `${secretPrefix}ARIA`
      const sHidden = `${secretPrefix}HIDDEN`
      const sPre = `${secretPrefix}PRE_HIDDEN`
      const sTable = `${secretPrefix}TABLE_HIDDEN`
      const visible = `${rng.pick(swedishPhrases)} REF_${i}`

      const scriptVariant = rng.pick([
        `<script>const x = "${sScript}";</script>`,
        `<script>const s = "</scripture>"; const k = "${sScript}";</script>`,
        `<script src=https://example.com/>${sScript}</script>`,
        `<SCRIPT type="module">${sScript}</SCRIPT>`,
        `<div>İ</div><script>${sScript}</script>`,
      ])
      const styleVariant = rng.pick([
        `<style>.x { content: "${sStyle}"; }</style>`,
        `<style>/* </stylesheet> */ .y { content: "${sStyle}"; }</style>`,
        `<style/>body { content: "${sStyle}"; }</style>`,
      ])
      const svgVariant = rng.pick([
        `<svg viewBox="0 0 10 10"><title>${sSvg}</title><text>${sSvg}</text></svg>`,
        `<svg><g><desc>${sSvg}</desc></g></svg>`,
      ])
      const buttonVariant = rng.pick([
        `<button type="button">${sBtn}</button>`,
        `<button/><span>${sBtn}</span></button>`,
        `<button aria-label="copy"><span>${sBtn}</span></button>`,
      ])
      const ariaVariant = rng.pick([
        `<div aria-hidden="true"><p><span>${sAria}</span></p></div>`,
        `<span aria-hidden="TRUE">${sAria}</span>`,
        `<div aria-hidden=" true "><a href="/x">${sAria}</a></div>`,
        `<div aria-hidden="true" data-x=/>${sAria}</div>`,
        `<section hidden><p>${sHidden}</p></section>`,
      ])
      const preVariant = `<pre><code>const ok = ${i};</code><script>${sPre}</script><button>${sPre}</button><span aria-hidden="true">${sPre}</span></pre>`
      const tableVariant = `<table><thead aria-hidden="true"><tr><th>${sTable}</th></tr></thead><tbody><tr aria-hidden="true"><td>${sTable}</td></tr><tr><td>Kolumn</td><td aria-hidden="true">${sTable}</td></tr><tr></tr></tbody></table>`
      const malformedJunk = rng.pick([
        '<<<>>></stray><div __proto__="x" constructor="y" toString="z">',
        '<!-- unclosed comment? --> <unclosed attr="a>b">',
        `<template><main>${secretPrefix}TEMPLATE</main></template>`,
        `<noscript>${secretPrefix}NOSCRIPT</noscript>`,
      ])

      const html = [
        '<!doctype html>',
        '<html lang="sv">',
        `<head><title>Sida ${i} ${rng.pick(hostileEntities)}</title><meta name="description" content="Beskrivning ${rng.pick(hostileEntities)}"></head>`,
        '<body>',
        svgVariant,
        malformedJunk,
        '<main>',
        `<h1>Rubrik ${i}</h1>`,
        `<p>${visible} ${rng.pick(hostileEntities)} ${rng.pick(hostileEntities)}</p>`,
        scriptVariant,
        styleVariant,
        buttonVariant,
        ariaVariant,
        preVariant,
        tableVariant,
        '</main>',
        `<footer><p>Sidfot ${i}</p><button>${sBtn}</button></footer>`,
        '</body></html>',
      ].join('\n')

      const result = htmlToMarkdown(html, `${SITE}/maskera`)
      expect(result.markdown).toContain(`REF_${i}`)
      expect(result.markdown).not.toContain(secretPrefix)
      expect(result.title).not.toContain(secretPrefix)
      expect(result.markdown).not.toContain('\u2014')
      expect(({} as Record<string, unknown>).polluted).toBeUndefined()
    }
  })

  it('locks explicit regressions for every discovered security and parser counterexample', async () => {
    const { env } = createAdversarialAssetsEnv()

    // Regression 1: protocol-relative open redirect via trailing slash on //evil.com/ and ///evil.com/
    for (const hostile of [
      'https://hagvall-labs.com//evil.com/',
      'https://hagvall-labs.com///evil.com/path/',
      'https://hagvall-labs.com/\\evil.com/',
      'https://hagvall-labs.com///',
      'https://hagvall-labs.com/%2f/evil.com/',
    ]) {
      const url = new URL(hostile)
      expect(permanentRedirect(url), `permanentRedirect(${hostile})`).toBeNull()
      const res = await worker.fetch(new Request(url.href), env)
      expect(res.status).toBe(404)
      expect(res.headers.get('location')).toBeNull()
    }

    // Regression 2: www.hagvall-labs.com//evil.com/ collapses leading slashes on apex redirect
    expect(apexRedirectUrl(SITE, new URL('https://www.hagvall-labs.com//evil.com/?a=1'))).toBe(
      'https://hagvall-labs.com/evil.com/?a=1',
    )

    // Regression 3: encoded, double-encoded, uppercase, and dot-segment _pages escapes
    for (const bypass of [
      '/_pages',
      '/_pages/',
      '/_pages/index.html',
      '/%5fpages/index.html',
      '/%5Fpages/404.md',
      '/%255fpages/index.html',
      '/_pages%2findex.html',
      '/foo/%2e%2e/_pages/index.html',
      '//_pages/index.html',
      '/_PAGES/index.html',
      '/_pages%00/index.html',
    ]) {
      const res = await worker.fetch(new Request(new URL(`${SITE}${bypass}`).href), env)
      expect(res.status, `${bypass} must not serve 200`).not.toBe(200)
      expect(await res.text()).not.toContain(INTERNAL_PAGE_SENTINEL)
    }

    // Regression 4: decodeEntities out-of-range / surrogate code points must not throw RangeError
    expect(() => decodeEntities('&#99999999; &#x110000; &#xD800; &#0;')).not.toThrow()
    expect(decodeEntities('&#99999999;')).toBe('\uFFFD')
    expect(decodeEntities('&#x110000;')).toBe('\uFFFD')

    // Regression 5: </scripture> and <script src=.../> must not leak script bodies into Markdown
    const md1 = htmlToMarkdown(
      '<main><script>const s = "</scripture>"; const SECRET = "NO_LEAK_1";</script><p>Synlig</p></main>',
      SITE,
    )
    expect(md1.markdown).toContain('Synlig')
    expect(md1.markdown).not.toContain('NO_LEAK_1')

    const md2 = htmlToMarkdown(
      '<main><script src=https://example.com/>const SECRET = "NO_LEAK_2";</script><p>Synlig</p></main>',
      SITE,
    )
    expect(md2.markdown).not.toContain('NO_LEAK_2')

    // Regression 6: <pre> and <table> must strip nested script, button, and aria-hidden text
    const md3 = htmlToMarkdown(
      '<main><pre><code>ok()</code><script>PRE_LEAK</script><button>Copy</button><span aria-hidden="true">1</span></pre>' +
        '<table><tbody aria-hidden="true"><tr><td>TBODY_LEAK</td></tr></tbody>' +
        '<tbody><tr><td>OK</td><td aria-hidden="true">TD_LEAK</td></tr></tbody></table></main>',
      SITE,
    )
    expect(md3.markdown).toContain('ok()')
    expect(md3.markdown).toContain('| OK |')
    expect(md3.markdown).not.toContain('PRE_LEAK')
    expect(md3.markdown).not.toContain('Copy')
    expect(md3.markdown).not.toContain('TBODY_LEAK')
    expect(md3.markdown).not.toContain('TD_LEAK')

    // Regression 7: fallback 404 (when _pages/404.* is absent) still carries Vary: Accept and security headers
    const { env: missing404Env } = createAdversarialAssetsEnv({ drop404: true })
    const fallback404 = await worker.fetch(new Request(`${SITE}/missing`), missing404Env)
    expect(fallback404.status).toBe(404)
    expect(fallback404.headers.get('vary')).toBe('Accept')
    assertAllSecurityHeaders(fallback404, 'fallback 404')

    // Regression 8: direct .md URLs serve Markdown with noindex + canonical Link + tokens, while blocking _pages/*.md escapes
    const { env: mdEnv } = createAdversarialAssetsEnv()
    const directRes = await worker.fetch(new Request(`${SITE}/maskera.md`), mdEnv)
    expect(directRes.status).toBe(200)
    expect(directRes.headers.get('content-type')).toContain('text/markdown')
    expect(directRes.headers.get('content-language')).toBe('sv')
    expect(directRes.headers.get('x-robots-tag')).toBe('noindex, follow')
    expect(directRes.headers.get('link')).toContain(`rel="canonical"`)
    expect(Number(directRes.headers.get('x-markdown-tokens'))).toBeGreaterThan(0)
    assertAllSecurityHeaders(directRes, '/maskera.md')

    for (const hostileMd of ['/_pages/index.md', '/_pages/maskera.md', '/%5fpages/index.md', '/foo/../_pages/index.md', '/no-such-page.md']) {
      const badMd = await worker.fetch(new Request(new URL(`${SITE}${hostileMd}`).href), mdEnv)
      expect(badMd.status, `${hostileMd} must not return 200`).toBe(404)
      assertAllSecurityHeaders(badMd, hostileMd)
    }

    // Regression 9: <figure> lightbox trigger preserves non-hidden <img> alt/src while keeping <button> text stripped
    const mdFig = htmlToMarkdown(
      '<main><figure><button aria-label="Zoom">ZOOM_BTN_TEXT<img src="/projects/eneo-tvatt.webp" alt="Eneo screenshot"/></button><figcaption>Caption text</figcaption></figure></main>',
      SITE,
    )
    expect(mdFig.markdown).toContain('![Eneo screenshot](https://hagvall-labs.com/projects/eneo-tvatt.webp)')
    expect(mdFig.markdown).toContain('Caption text')
    expect(mdFig.markdown).not.toContain('ZOOM_BTN_TEXT')

    // Regression 10: non-image <figure> (e.g. DemoStage on home page) preserves its full markup and code blocks while stripping aria-hidden chrome
    const mdDemo = htmlToMarkdown(
      '<main><figure><figcaption>ASP.NET Web Forms demo</figcaption><div aria-hidden="true">CHROME_SECRET</div><dl><dt>Objekt</dt><dd>Tvättstuga 1</dd></dl><pre><code>lediga_pass(datum: "2026-12-03")</code></pre></figure></main>',
      SITE,
    )
    expect(mdDemo.markdown).toContain('ASP.NET Web Forms demo')
    expect(mdDemo.markdown).toContain('- **Objekt:** Tvättstuga 1')
    expect(mdDemo.markdown).toContain('lediga_pass(datum: "2026-12-03")')
    expect(mdDemo.markdown).not.toContain('CHROME_SECRET')
  })
})
