import { describe, expect, it } from 'bun:test'

import { CONTENT_SIGNAL } from '../scripts/site-http'
import worker from '../worker/index'

const SITE = 'https://hagvall-labs.com'

const ALL_PAGES = [
  ['/', '/en', 'en'],
  ['/en', '/', 'sv'],
  ['/system-utan-api', '/en/systems-without-api', 'en'],
  ['/en/systems-without-api', '/system-utan-api', 'sv'],
  ['/mcp-integration', '/en/mcp-integration', 'en'],
  ['/en/mcp-integration', '/mcp-integration', 'sv'],
  ['/verktyg/forstudie-koll', '/en/tools/feasibility-check', 'en'],
  ['/en/tools/feasibility-check', '/verktyg/forstudie-koll', 'sv'],
  ['/maskera', '/en/maskera', 'en'],
  ['/en/maskera', '/maskera', 'sv'],
  ['/projekt', '/en/projects', 'en'],
  ['/en/projects', '/projekt', 'sv'],
  ['/om', '/en/about', 'en'],
  ['/en/about', '/om', 'sv'],
  ['/kontakt', '/en/contact', 'en'],
  ['/en/contact', '/kontakt', 'sv'],
  ['/integritet', '/en/privacy', 'en'],
  ['/en/privacy', '/integritet', 'sv'],
] as const

function makeEnv() {
  const files = new Map<string, { body: string; contentType: string }>([
    ['/llms.txt', { body: '# Hägvall Labs AB\n\nOverview text.\n', contentType: 'text/plain' }],
    ['/llms-full.txt', { body: '# Hägvall Labs Full\n\nFull text.\n', contentType: 'text/plain' }],
    [
      '/.well-known/security.txt',
      { body: 'Contact: mailto:work@joelhagvall.com\n', contentType: 'text/plain' },
    ],
    ['/_pages/404.html', { body: '<html><main><h1>404</h1></main></html>', contentType: 'text/html' }],
    ['/_pages/404.md', { body: '# 404\n\n/sitemap.xml /llms.txt\n', contentType: 'text/markdown' }],
    ['/_pages/en/404.html', { body: '<html><main><h1>404</h1></main></html>', contentType: 'text/html' }],
    ['/_pages/en/404.md', { body: '# 404\n\n/sitemap.xml /llms.txt\n', contentType: 'text/markdown' }],
  ])
  for (const [path] of ALL_PAGES) {
    const file = path === '/' ? 'index' : path.slice(1)
    files.set(`/_pages/${file}.html`, {
      body: `<html><main><h1>${path}</h1></main></html>`,
      contentType: 'text/html; charset=utf-8',
    })
    files.set(`/_pages/${file}.md`, {
      body: `# ${path}\n\nContent for ${path}.\n`,
      contentType: 'text/markdown; charset=utf-8',
    })
  }
  return {
    ASSETS: {
      async fetch(request: Request): Promise<Response> {
        const hit = files.get(new URL(request.url).pathname)
        if (!hit) return new Response('Not found', { status: 404 })
        return new Response(hit.body, {
          status: 200,
          headers: { 'content-type': hit.contentType },
        })
      },
    },
  }
}

describe('Worker AI SEO & Agent Readiness headers', () => {
  it('emits Content-Signal and full RFC 8288 Link headers on all 12 HTML and Markdown routes', async () => {
    const env = makeEnv()
    for (const [path, altPath, altLocale] of ALL_PAGES) {
      const htmlRes = await worker.fetch(new Request(`${SITE}${path}`), env)
      expect(htmlRes.status, path).toBe(200)
      expect(htmlRes.headers.get('content-signal'), path).toBe(CONTENT_SIGNAL)
      const link = htmlRes.headers.get('link') ?? ''
      const svPath = altLocale === 'en' ? path : altPath
      const enPath = altLocale === 'en' ? altPath : path
      expect(link, path).toContain(`<${SITE}${path}>; rel="canonical"`)
      expect(link, path).toContain(`<${SITE}${path}>; rel="alternate"; type="text/markdown"`)
      expect(link, path).toContain(`<${SITE}${svPath}>; rel="alternate"; hreflang="sv"`)
      expect(link, path).toContain(`<${SITE}${enPath}>; rel="alternate"; hreflang="en"`)
      expect(link, path).toContain(`<${SITE}${svPath}>; rel="alternate"; hreflang="x-default"`)
      expect(link, path).toContain(`<${SITE}/llms.txt>; rel="describedby"; type="text/plain"`)
      expect(link, path).toContain(`<${SITE}/sitemap.xml>; rel="sitemap"; type="application/xml"`)

      const mdRes = await worker.fetch(
        new Request(`${SITE}${path}`, { headers: { accept: 'text/markdown' } }),
        env,
      )
      expect(mdRes.status, `${path} md`).toBe(200)
      expect(mdRes.headers.get('content-signal'), `${path} md`).toBe(CONTENT_SIGNAL)
      expect(Number(mdRes.headers.get('x-markdown-tokens')), `${path} md`).toBeGreaterThan(0)
      expect(mdRes.headers.get('link'), `${path} md`).toContain(
        `<${SITE}${path}>; rel="canonical"; type="text/html"`,
      )
    }
  })

  it('emits UTF-8, Content-Signal and x-markdown-tokens on /llms.txt, /llms-full.txt and security.txt', async () => {
    const env = makeEnv()

    const llms = await worker.fetch(new Request(`${SITE}/llms.txt`), env)
    expect(llms.status).toBe(200)
    expect(llms.headers.get('content-type')).toBe('text/plain; charset=utf-8')
    expect(llms.headers.get('content-signal')).toBe(CONTENT_SIGNAL)
    expect(Number(llms.headers.get('x-markdown-tokens'))).toBeGreaterThan(0)

    const llmsFull = await worker.fetch(new Request(`${SITE}/llms-full.txt`), env)
    expect(llmsFull.status).toBe(200)
    expect(llmsFull.headers.get('content-type')).toBe('text/markdown; charset=utf-8')
    expect(llmsFull.headers.get('content-signal')).toBe(CONTENT_SIGNAL)
    expect(llmsFull.headers.get('x-robots-tag')).toBe('noindex, follow')
    expect(Number(llmsFull.headers.get('x-markdown-tokens'))).toBeGreaterThan(0)

    const sec = await worker.fetch(new Request(`${SITE}/.well-known/security.txt`), env)
    expect(sec.status).toBe(200)
    expect(sec.headers.get('content-type')).toBe('text/plain; charset=utf-8')
    expect(sec.headers.get('content-signal')).toBe(CONTENT_SIGNAL)
  })

  it('never emits rel=canonical or Content-Signal on 404 responses', async () => {
    const env = makeEnv()
    for (const accept of ['text/html', 'text/markdown']) {
      const res = await worker.fetch(
        new Request(`${SITE}/does-not-exist`, { headers: { accept } }),
        env,
      )
      expect(res.status).toBe(404)
      expect(res.headers.get('content-signal')).toBeNull()
      expect(res.headers.get('link') ?? '').not.toContain('rel="canonical"')
      expect(res.headers.get('link') ?? '').toContain('rel="describedby"')
    }
  })
})
