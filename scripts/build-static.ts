// Prerenders every page for the Cloudflare Worker (worker/index.ts), after
// `vite build`. The site has no per-request data, so the Worker never runs
// React: it serves these files and only negotiates, redirects and sets
// headers. For each URL in public/sitemap.xml, and for the 404 page in both
// languages, it writes the HTML (with the hydration priority rewrite) and
// the Markdown representation to dist/client/_pages/, generates
// dist/client/llms-full.txt from the prerendered Markdown pages, and writes a
// _headers file that gives the static assets the same security headers.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { htmlToMarkdown } from './html-to-markdown'
import { lowerHydrationPriority, pageFile, securityHeaders } from './site-http'

const root = join(import.meta.dir, '..')
const site = 'https://hagvall-labs.com'
const clientRoot = join(root, 'dist/client')
const pagesRoot = join(clientRoot, '_pages')
const mod = await import(join(root, 'dist/server/server.js'))
const handler = mod.default

const sitemap = readFileSync(join(root, 'public/sitemap.xml'), 'utf8')
const pagePaths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
  ([, loc]) => new URL(loc).pathname,
)
if (pagePaths.length === 0) throw new Error('public/sitemap.xml lists no pages')

async function render(pathname: string): Promise<Response> {
  const req = new Request(site + pathname, { headers: { accept: 'text/html' } })
  return typeof handler === 'function' ? await handler(req) : await handler.fetch(req)
}

function write(file: string, body: string) {
  const path = join(pagesRoot, file)
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, body)
}

function stripMarkdownFooter(markdown: string): string {
  const marker = '\n\n---\n\n'
  const idx = markdown.lastIndexOf(marker)
  return idx === -1 ? markdown.trim() : markdown.slice(0, idx).trim()
}

const fullDocs: Array<{ pathname: string; lang: string; title: string; body: string }> = []

async function prerender(pathname: string, name: string, status: number, includeInFull = false) {
  const res = await render(pathname)
  if (res.status !== status) {
    throw new Error(`${pathname}: expected ${status}, got ${res.status}`)
  }
  const html = await res.text()
  const rendered = htmlToMarkdown(html, site + pathname)
  write(`${name}.html`, lowerHydrationPriority(html))
  write(`${name}.md`, rendered.markdown)
  if (includeInFull) {
    // Strip YAML front matter and repeated footer so llms-full.txt stays
    // compact, token-efficient and free of duplicate boilerplate.
    const withoutFront = rendered.markdown.replace(/^---\n[\s\S]*?\n---\n\n/, '')
    fullDocs.push({
      pathname,
      lang: rendered.lang,
      title: rendered.title,
      body: stripMarkdownFooter(withoutFront),
    })
  }
}

for (const pathname of pagePaths) {
  await prerender(pathname, pageFile(pathname), 200, true)
}
// The 404 page renders in the language of the path it was asked for.
await prerender('/this-page-does-not-exist', '404', 404)
await prerender('/en/this-page-does-not-exist', 'en/404', 404)

// Build dist/client/llms-full.txt (llmstxt.org companion): complete site
// content in one token-efficient Markdown document, derived automatically from
// the prerendered pages so it can never drift.
const svDocs = fullDocs.filter((d) => d.lang === 'sv')
const enDocs = fullDocs.filter((d) => d.lang === 'en')
const formatSection = (doc: { pathname: string; lang: string; title: string; body: string }) =>
  [
    `<!-- Source: ${site}${doc.pathname} (${doc.lang}) -->`,
    `Source URL: ${site}${doc.pathname}`,
    '',
    doc.body,
  ].join('\n')

const llmsFull = [
  '# Hägvall Labs: Complete Site Content',
  '',
  '> Full Markdown export of every public page on https://hagvall-labs.com (Swedish and English), generated automatically at build time. For the concise overview and link index, see https://hagvall-labs.com/llms.txt.',
  '',
  '## Swedish Pages (Svenska)',
  '',
  svDocs.map(formatSection).join('\n\n---\n\n'),
  '',
  '---',
  '',
  '## English Pages',
  '',
  enDocs.map(formatSection).join('\n\n---\n\n'),
  '',
  '---',
  '',
  `Summary index: ${site}/llms.txt`,
  `Sitemap: ${site}/sitemap.xml`,
  `Security contact: ${site}/.well-known/security.txt`,
  '',
].join('\n')

writeFileSync(join(clientRoot, 'llms-full.txt'), llmsFull)

// Responses the Worker builds get these headers in code. Static assets it
// never sees (run_worker_first excludes /assets/*) get them from _headers;
// the hashed bundles never change, so they are cached for good.
const headerLines = Object.entries(securityHeaders).map(([name, value]) => `  ${name}: ${value}`)
writeFileSync(
  join(clientRoot, '_headers'),
  [
    '/*',
    ...headerLines,
    '/assets/*',
    '  cache-control: public, max-age=31536000, immutable',
    '/llms-full.txt',
    '  content-type: text/markdown; charset=utf-8',
    '  x-robots-tag: noindex, follow',
    '',
  ].join('\n'),
)

// Finder metadata copied from public/ on the Mac is never uploaded.
writeFileSync(join(clientRoot, '.assetsignore'), '.DS_Store\n')

console.log(
  `prerendered ${pagePaths.length} pages, 2 not-found pages, and llms-full.txt (${llmsFull.length} bytes) to dist/client`,
)
