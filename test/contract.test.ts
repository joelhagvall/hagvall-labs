import { describe, expect, it } from 'bun:test'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

import enCopy from '../src/i18n/en.json'
import feasibilityEnCopy from '../src/i18n/feasibility/en.json'
import feasibilitySvCopy from '../src/i18n/feasibility/sv.json'
import maskeraEnCopy from '../src/i18n/maskera/en.json'
import maskeraSvCopy from '../src/i18n/maskera/sv.json'
import mcpEnCopy from '../src/i18n/mcp/en.json'
import mcpSvCopy from '../src/i18n/mcp/sv.json'
import systemsEnCopy from '../src/i18n/systems/en.json'
import systemsSvCopy from '../src/i18n/systems/sv.json'
import svCopy from '../src/i18n/sv.json'
import {
  aboutJsonLd,
  contactEmail,
  contactJsonLd,
  feasibilityCheckJsonLd,
  homeJsonLd,
  maskeraJsonLd,
  maskeraModelMb,
  maskeraSite,
  maskeraVersion,
  mcpIntegrationJsonLd,
  pageFromPath,
  pageHead,
  pagePaths,
  privacyJsonLd,
  projectsJsonLd,
  selectedProjects,
  site,
  systemsWithoutApiJsonLd,
} from '../src/seo'
import {
  estimateMarkdownTokens,
  localePathPairs,
  lowerHydrationPriority,
  markdownEndpointFile,
  negotiate,
  notAcceptable,
} from '../scripts/site-http'

const repoRoot = path.resolve(import.meta.dir, '..')
const productContractPath = path.resolve(repoRoot, '..', 'maskera', 'docs', 'product-contract.json')

interface ProductContract {
  plans: {
    free: { priceSek: number; monthlyAiLimit: number }
    pro: { priceSekMonthly: number; trialDays: number }
    team: { priceSekMonthly: number; minSeats: number }
  }
  packages: {
    core: string
    maskera: string
    mcp: string
  }
  sites: {
    public: string
    portal: string
  }
}

function readProductContract(): ProductContract | null {
  if (!existsSync(productContractPath)) return null
  return JSON.parse(readFileSync(productContractPath, 'utf8')) as ProductContract
}

function listTextFiles(dir: string): string[] {
  const results: string[] = []
  const entries = readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
    a.name.localeCompare(b.name),
  )
  for (const entry of entries) {
    if (entry.name === '.DS_Store') continue
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      results.push(...listTextFiles(full))
    } else if (entry.isFile() && /\.(ts|tsx|js|mjs|json|css|sh|md|txt|xml)$/i.test(entry.name)) {
      results.push(full)
    }
  }
  return results
}

function collectShapeIssues(sv: unknown, en: unknown, keyPath = '$'): string[] {
  const issues: string[] = []
  if (typeof sv !== typeof en) {
    issues.push(`${keyPath}: type mismatch (${typeof sv} vs ${typeof en})`)
    return issues
  }
  if (typeof sv === 'string' && typeof en === 'string') {
    if (sv.trim().length === 0) issues.push(`${keyPath}: empty sv string`)
    if (en.trim().length === 0) issues.push(`${keyPath}: empty en string`)
    return issues
  }
  if (Array.isArray(sv) || Array.isArray(en)) {
    if (!Array.isArray(sv) || !Array.isArray(en)) {
      issues.push(`${keyPath}: array/object mismatch`)
      return issues
    }
    if (sv.length !== en.length) {
      issues.push(`${keyPath}: array length mismatch (${sv.length} vs ${en.length})`)
    }
    const minLen = Math.min(sv.length, en.length)
    for (let i = 0; i < minLen; i++) {
      issues.push(...collectShapeIssues(sv[i], en[i], `${keyPath}[${i}]`))
    }
    return issues
  }
  if (sv !== null && en !== null && typeof sv === 'object' && typeof en === 'object') {
    const svObj = sv as Record<string, unknown>
    const enObj = en as Record<string, unknown>
    const svKeys = Object.keys(svObj).sort()
    const enKeys = Object.keys(enObj).sort()
    const svSet = new Set(svKeys)
    const enSet = new Set(enKeys)
    for (const k of svKeys) {
      if (!enSet.has(k)) issues.push(`${keyPath}.${k}: missing in en`)
    }
    for (const k of enKeys) {
      if (!svSet.has(k)) issues.push(`${keyPath}.${k}: missing in sv`)
    }
    for (const k of svKeys) {
      if (enSet.has(k)) {
        issues.push(...collectShapeIssues(svObj[k], enObj[k], `${keyPath}.${k}`))
      }
    }
  }
  return issues
}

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
  return { next, int, pick }
}

describe('hagvall-labs offline contract and guard checks', () => {
  it('syncs maskeraVersion and maskeraSite URLs with maskera product-contract.json', () => {
    expect(maskeraVersion).toMatch(/^\d+\.\d+\.\d+/)

    const contract = readProductContract()
    const expectedPublicSite = contract ? contract.sites.public : 'https://maskera.dev'

    if (contract) {
      expect(maskeraVersion).toBe(contract.packages.maskera)
    }

    expect(maskeraSite.home.sv).toBe(expectedPublicSite)
    expect(maskeraSite.home.en).toBe(`${expectedPublicSite}/en`)
    expect(maskeraSite.services.sv).toBe(`${expectedPublicSite}/tjanster`)
    expect(maskeraSite.services.en).toBe(`${expectedPublicSite}/en/services`)

    const ld = maskeraJsonLd('Test description')
    const appNode = ld['@graph'][0]
    expect(appNode && '@type' in appNode ? appNode['@type'] : null).toBe('SoftwareApplication')
    expect(appNode && 'url' in appNode ? appNode.url : null).toBe(expectedPublicSite)
    expect(appNode && 'softwareVersion' in appNode ? appNode.softwareVersion : null).toBe(
      maskeraVersion,
    )
  })

  it('keeps Maskera prices and quotas out of hagvall-labs copy and MaskeraPage', () => {
    const contract = readProductContract()
    const proPrice = contract?.plans.pro.priceSekMonthly ?? 149
    const teamPrice = contract?.plans.team.priceSekMonthly ?? 249
    const freeLimit = contract?.plans.free.monthlyAiLimit ?? 20

    const forbiddenPatterns: Array<{ label: string; regex: RegExp }> = [
      { label: `Pro price (${proPrice})`, regex: new RegExp(`\\b${proPrice}\\b`) },
      { label: `Team price (${teamPrice})`, regex: new RegExp(`\\b${teamPrice}\\b`) },
      {
        label: `Free AI quota (${freeLimit} gratis/free)`,
        regex: new RegExp(`\\b${freeLimit}\\s+(?:gratis|free|ai)\\b`, 'i'),
      },
      {
        label: 'Monthly price unit',
        regex: /\b(?:kr\/mån|sek\/mo|sek\/mån|per\s+månad|per\s+month)\b/i,
      },
    ]

    const filesToCheck = [
      path.join(repoRoot, 'src/i18n/maskera/sv.json'),
      path.join(repoRoot, 'src/i18n/maskera/en.json'),
      path.join(repoRoot, 'src/components/MaskeraPage.tsx'),
    ]

    for (const filePath of filesToCheck) {
      const content = readFileSync(filePath, 'utf8')
      for (const { label, regex } of forbiddenPatterns) {
        expect(
          regex.test(content),
          `${path.relative(repoRoot, filePath)} leaked forbidden pricing/quota pattern: ${label}`,
        ).toBe(false)
      }
    }
  })

  it('contains zero em dashes (U+2014) across source, scripts, tests, workflows, public metadata, and docs', () => {
    const filesToScan = [
      ...listTextFiles(path.join(repoRoot, 'src')),
      ...listTextFiles(path.join(repoRoot, 'scripts')),
      ...listTextFiles(path.join(repoRoot, 'test')),
      ...listTextFiles(path.join(repoRoot, 'worker')),
      ...listTextFiles(path.join(repoRoot, '.github')),
      path.join(repoRoot, 'public/llms.txt'),
      path.join(repoRoot, 'public/robots.txt'),
      path.join(repoRoot, 'public/sitemap.xml'),
      path.join(repoRoot, 'public/.well-known/security.txt'),
      path.join(repoRoot, 'AGENTS.md'),
      path.join(repoRoot, 'README.md'),
      path.join(repoRoot, 'brand/README.md'),
    ]

    const offenders: string[] = []
    for (const filePath of filesToScan) {
      const content = readFileSync(filePath, 'utf8')
      if (content.includes('\u2014')) {
        offenders.push(path.relative(repoRoot, filePath))
      }
    }

    expect(
      offenders,
      'Em dashes (U+2014) are forbidden; rewrite with comma, colon, or period (titles use |).',
    ).toEqual([])
  })

  it('maintains strict SV/EN i18n parity for root, Maskera, Systems, MCP, and Feasibility bundles', () => {
    expect(collectShapeIssues(svCopy, enCopy)).toEqual([])
    expect(collectShapeIssues(maskeraSvCopy, maskeraEnCopy)).toEqual([])
    expect(collectShapeIssues(systemsSvCopy, systemsEnCopy)).toEqual([])
    expect(collectShapeIssues(mcpSvCopy, mcpEnCopy)).toEqual([])
    expect(collectShapeIssues(feasibilitySvCopy, feasibilityEnCopy)).toEqual([])
  })

  it('keeps routes in lockstep across pagePaths, sitemap.xml, audit.sh, ci.yml, agent-checks.sh, site-http.ts, __root.tsx, and src/routes/', () => {
    const pageKeys = Object.keys(pagePaths) as Array<keyof typeof pagePaths>
    const expectedRoutes = Object.values(pagePaths)
      .flatMap((pair) => [pair.sv, pair.en])
      .sort()

    const sitemapXml = readFileSync(path.join(repoRoot, 'public/sitemap.xml'), 'utf8')
    const sitemapRoutes = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)]
      .map((match) => {
        const loc = match[1] as string
        expect(loc.startsWith(site)).toBe(true)
        const rel = loc.slice(site.length)
        return rel === '' ? '/' : rel
      })
      .sort()

    expect(
      sitemapRoutes,
      'public/sitemap.xml routes must match pagePaths in src/seo.ts (build-static.ts only prerenders sitemap URLs)',
    ).toEqual(expectedRoutes)

    // Every <url> block in sitemap.xml must declare valid lastmod plus sv, en, and x-default hreflang alternates.
    const urlBlocks = [...sitemapXml.matchAll(/<url>([\s\S]*?)<\/url>/g)]
    expect(urlBlocks.length).toBe(expectedRoutes.length)
    for (const block of urlBlocks) {
      const inner = block[1] as string
      expect(inner).toMatch(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/)
      expect(inner).toContain('hreflang="sv"')
      expect(inner).toContain('hreflang="en"')
      expect(inner).toContain('hreflang="x-default"')
    }

    // Every <image:loc> in sitemap.xml must point to an existing asset under public/.
    const imageLocs = [...sitemapXml.matchAll(/<image:loc>([^<]+)<\/image:loc>/g)].map(
      (match) => match[1] as string,
    )
    expect(imageLocs.length).toBeGreaterThanOrEqual(10)
    for (const imgUrl of imageLocs) {
      expect(imgUrl.startsWith(`${site}/`)).toBe(true)
      const relPath = imgUrl.slice(site.length + 1)
      expect(existsSync(path.join(repoRoot, 'public', relPath)), `Missing sitemap image: ${relPath}`).toBe(true)
    }

    const auditScript = readFileSync(path.join(repoRoot, 'scripts/audit.sh'), 'utf8')
    const forLoopMatch = auditScript.match(/for\s+entry\s+in\s+([^\n;]+);/)
    expect(forLoopMatch).not.toBeNull()
    const auditEntries = [...(forLoopMatch?.[1] ?? '').matchAll(/"([^":]+):(\/[^"]*)"/g)]
    const auditNames = auditEntries.map((m) => m[1] as string)
    const auditRoutes = auditEntries.map((m) => m[2] as string).sort()

    expect(
      auditRoutes,
      'scripts/audit.sh route list must match pagePaths in src/seo.ts',
    ).toEqual(expectedRoutes)

    // .github/workflows/ci.yml route matrix must match scripts/audit.sh route names.
    const ciYml = readFileSync(path.join(repoRoot, '.github/workflows/ci.yml'), 'utf8')
    const matrixMatch = ciYml.match(/^\s*route:\s*\[([^\]]+)\]/m)
    expect(matrixMatch, 'Missing matrix.route in .github/workflows/ci.yml').not.toBeNull()
    const ciRoutes = (matrixMatch?.[1] ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    expect(
      [...ciRoutes].sort(),
      '.github/workflows/ci.yml matrix.route must match route names in scripts/audit.sh',
    ).toEqual([...auditNames].sort())

    // scripts/agent-checks.sh route loop must cover every route in pagePaths.
    const agentChecks = readFileSync(path.join(repoRoot, 'scripts/agent-checks.sh'), 'utf8')
    const agentLoopMatch = agentChecks.match(/for\s+path\s+in\s+([^\n;]+);/)
    expect(agentLoopMatch, 'Missing route loop in scripts/agent-checks.sh').not.toBeNull()
    const agentRoutes = (agentLoopMatch?.[1] ?? '').trim().split(/\s+/).sort()
    expect(
      agentRoutes,
      'scripts/agent-checks.sh route loop must match pagePaths in src/seo.ts',
    ).toEqual(expectedRoutes)

    // scripts/site-http.ts localePathPairs must match pagePaths 1-for-1 for RFC 8288 hreflang Link headers.
    const expectedLocalePairs: Record<string, { sv: string; en: string }> = {}
    for (const pair of Object.values(pagePaths)) {
      expectedLocalePairs[pair.sv] = pair
      expectedLocalePairs[pair.en] = pair
    }
    expect(
      localePathPairs,
      'localePathPairs in scripts/site-http.ts must match pagePaths in src/seo.ts',
    ).toEqual(expectedLocalePairs)

    // pageFromPath() must round-trip every route back to its PageKey.
    for (const key of pageKeys) {
      expect(pageFromPath(pagePaths[key].sv), `pageFromPath(${pagePaths[key].sv})`).toBe(key)
      expect(pageFromPath(pagePaths[key].en), `pageFromPath(${pagePaths[key].en})`).toBe(key)
    }

    // Every route in pagePaths must have a route wrapper file under src/routes/ calling pageHead().
    for (const routePath of expectedRoutes) {
      const relFile =
        routePath === '/'
          ? 'src/routes/index.tsx'
          : routePath === '/en'
            ? 'src/routes/en/index.tsx'
            : `src/routes${routePath}.tsx`
      const fullPath = path.join(repoRoot, relFile)
      expect(existsSync(fullPath), `Missing route wrapper ${relFile} for ${routePath}`).toBe(true)
      const src = readFileSync(fullPath, 'utf8')
      expect(src, `${relFile} must build its head with pageHead()`).toContain('pageHead(')
    }

    // NotFound page list in __root.tsx must list every PageKey in both languages.
    const rootSrc = readFileSync(path.join(repoRoot, 'src/routes/__root.tsx'), 'utf8')
    for (const key of pageKeys) {
      const matches = [...rootSrc.matchAll(new RegExp(`\\b${key}:\\s*'`, 'g'))]
      expect(
        matches.length,
        `notFoundCopy in src/routes/__root.tsx must list ${key} in both sv and en`,
      ).toBeGreaterThanOrEqual(2)
    }
  })

  it('states the Maskera model size from maskeraModelMb everywhere', () => {
    // The model size is copy in three places and JSON-LD in one; a stale
    // hand-typed figure (43 MB after the 68 MB model shipped) is what this
    // catches. CI checks maskeraModelMb itself against the maskera release.
    const sources = {
      'src/i18n/sv.json': JSON.stringify(svCopy),
      'src/i18n/en.json': JSON.stringify(enCopy),
      'src/i18n/maskera/sv.json': JSON.stringify(maskeraSvCopy),
      'src/i18n/maskera/en.json': JSON.stringify(maskeraEnCopy),
      'public/llms.txt': readFileSync(path.join(repoRoot, 'public/llms.txt'), 'utf8'),
      'maskeraJsonLd(sv)': JSON.stringify(maskeraJsonLd('', 'sv')),
      'maskeraJsonLd(en)': JSON.stringify(maskeraJsonLd('', 'en')),
    }
    let mentions = 0
    for (const [source, text] of Object.entries(sources)) {
      for (const match of text.matchAll(/\b(\d+) ?MB\b/g)) {
        mentions++
        expect(Number(match[1]), `${source}: "${match[0]}" should be ${maskeraModelMb} MB (maskeraModelMb in src/seo.ts)`).toBe(maskeraModelMb)
      }
    }
    expect(mentions).toBeGreaterThanOrEqual(5)
  })

  it('keeps public/.well-known/security.txt Expires in the future', () => {
    const content = readFileSync(path.join(repoRoot, 'public/.well-known/security.txt'), 'utf8')
    expect(content).toContain('Contact: mailto:')
    expect(content).toContain('Canonical: https://hagvall-labs.com/.well-known/security.txt')

    const expiresMatch = content.match(/^Expires:\s*(.+)$/m)
    expect(expiresMatch).not.toBeNull()

    const expiresMs = Date.parse((expiresMatch?.[1] ?? '').trim())
    expect(Number.isFinite(expiresMs)).toBe(true)
    expect(expiresMs).toBeGreaterThan(Date.now())
  })

  it('satisfies negotiate() content-negotiation invariants across 600 randomized Accept headers', () => {
    const rng = createRng(0x4a6b8c9d)

    // Core deterministic boundary checks.
    expect(negotiate(null)).toBe('html')
    expect(negotiate('')).toBe('html')
    expect(negotiate('   ')).toBe('html')
    expect(negotiate('*/*')).toBe('html')
    expect(negotiate('text/markdown')).toBe('markdown')
    expect(negotiate('text/html')).toBe('html')
    expect(negotiate('text/markdown, text/html;q=0.8')).toBe('markdown')
    expect(negotiate('text/markdown;q=0, text/html')).toBe('html')
    expect(negotiate('text/markdown;q=0, text/html;q=0, */*;q=0')).toBeNull()
    expect(negotiate('application/json')).toBeNull()

    const res406 = notAcceptable('application/json')
    expect(res406.status).toBe(406)
    expect(res406.headers.get('vary')).toBe('Accept')

    const mediaPool = [
      'text/html',
      'text/markdown',
      'text/*',
      '*/*',
      'application/json',
      'application/xml',
      'image/webp',
      'text/plain',
      'text/csv',
      'audio/*',
      '',
      'invalid-token',
      'text/',
      '/html',
    ]
    const qPool = ['', ';q=1', ';q=0.9', ';q=0.5', ';q=0.1', ';q=0', ';q=abc', ';q=-1', ';q=2', ';v=1']
    const nonMatchingPool = ['application/json', 'application/xml', 'image/png', 'text/csv', 'video/mp4']

    // 200 fully randomized Accept headers: valid output, never throws, case-insensitive.
    for (let i = 0; i < 200; i++) {
      const partCount = rng.int(1, 6)
      const parts: string[] = []
      for (let p = 0; p < partCount; p++) {
        parts.push(`${rng.pick(mediaPool)}${rng.pick(qPool)}`)
      }
      const header = parts.join(rng.pick([', ', ',', ' , ']))
      const result = negotiate(header)
      expect(result === 'html' || result === 'markdown' || result === null).toBe(true)
      expect(negotiate(header.toUpperCase())).toBe(negotiate(header.toLowerCase()))
    }

    // 150 markdown-preferred randomized headers: must always resolve to 'markdown'.
    for (let i = 0; i < 150; i++) {
      const mdQ = (rng.int(5, 10) / 10).toFixed(1)
      const htmlQ = (rng.int(0, Math.round(Number(mdQ) * 10) - 1) / 10).toFixed(1)
      const noise = `${rng.pick(nonMatchingPool)};q=${(rng.int(0, 10) / 10).toFixed(1)}`
      const order = rng.int(0, 2)
      const parts =
        order === 0
          ? [`text/markdown;q=${mdQ}`, `text/html;q=${htmlQ}`, noise]
          : order === 1
            ? [noise, `text/html;q=${htmlQ}`, `text/markdown;q=${mdQ}`]
            : [`text/html;q=${htmlQ}`, `text/markdown;q=${mdQ}`, '*/*;q=0.1']
      expect(negotiate(parts.join(', '))).toBe('markdown')
    }

    // 150 html-preferred randomized headers: must always resolve to 'html'.
    for (let i = 0; i < 150; i++) {
      const htmlQ = (rng.int(5, 10) / 10).toFixed(1)
      const mdQ = (rng.int(0, Math.round(Number(htmlQ) * 10) - 1) / 10).toFixed(1)
      const noise = `${rng.pick(nonMatchingPool)};q=1`
      const parts =
        i % 2 === 0
          ? [`text/html;q=${htmlQ}`, `text/markdown;q=${mdQ}`, noise]
          : [noise, `text/markdown;q=${mdQ}`, `text/html;q=${htmlQ}`]
      expect(negotiate(parts.join(', '))).toBe('html')
    }

    // 100 unsatisfiable Accept headers: must always resolve to null (406).
    for (let i = 0; i < 100; i++) {
      const count = rng.int(1, 4)
      const parts: string[] = []
      for (let p = 0; p < count; p++) {
        parts.push(`${rng.pick(nonMatchingPool)};q=${(rng.int(1, 10) / 10).toFixed(1)}`)
      }
      if (i % 3 === 0) parts.push('text/html;q=0', 'text/markdown;q=0')
      expect(negotiate(parts.join(', '))).toBeNull()
    }
  })

  it('builds a connected, localized Schema.org Knowledge Graph and complete head metadata for all 18 routes', () => {
    const pages = [
      'home',
      'systemsWithoutApi',
      'mcpIntegration',
      'feasibilityCheck',
      'maskera',
      'projects',
      'about',
      'contact',
      'privacy',
    ] as const
    const langs = ['sv', 'en'] as const

    for (const lang of langs) {
      const t = lang === 'sv' ? svCopy : enCopy
      for (const page of pages) {
        const meta = t.meta[page]
        expect(meta.title.length, `${lang}.${page} title length`).toBeGreaterThanOrEqual(20)
        expect(meta.title.length, `${lang}.${page} title length`).toBeLessThanOrEqual(65)
        expect(meta.description.length, `${lang}.${page} description length`).toBeGreaterThanOrEqual(80)
        expect(meta.description.length, `${lang}.${page} description length`).toBeLessThanOrEqual(165)

        const head = pageHead({
          lang,
          page,
          title: meta.title,
          description: meta.description,
          ogTitle: meta.ogTitle,
          ogDescription: meta.ogDescription,
        })
        const metaByName = new Map(
          head.meta
            .filter((m): m is { name: string; content: string } => 'name' in m && typeof m.name === 'string')
            .map((m) => [m.name, m.content]),
        )
        const metaByProp = new Map(
          head.meta
            .filter((m): m is { property: string; content: string } => 'property' in m && typeof m.property === 'string')
            .map((m) => [m.property, m.content]),
        )

        expect(metaByName.get('robots')).toContain('max-image-preview:large')
        expect(metaByName.get('twitter:card')).toBe('summary_large_image')
        expect(metaByName.get('twitter:image')).toBe(`${site}/brand/og-image-${lang}.png`)
        expect(metaByName.get('twitter:image:alt')).toBeTruthy()
        expect(metaByProp.get('og:image:type')).toBe('image/png')
        expect(head.links.some((l) => l.rel === 'canonical' && l.href === site + pagePaths[page][lang])).toBe(true)
        expect(head.links.some((l) => l.rel === 'alternate' && 'type' in l && l.type === 'text/markdown')).toBe(true)
      }

      const home = homeJsonLd(lang)
      const homeTypes = home['@graph'].map((n) => n['@type'])
      expect(homeTypes).toContain('WebSite')
      expect(homeTypes).toContain('Person')
      expect(homeTypes).toContain('WebPage')
      const homeServices = home['@graph'].filter((n) => n['@type'] === 'Service')
      expect(homeServices).toHaveLength(3)
      for (const svc of homeServices) {
        expect('url' in svc ? svc.url : '').toBe(`${site}${pagePaths.home[lang]}#services`)
      }

      const maskera = maskeraJsonLd(t.meta.maskera.schemaDescription, lang, ['Webbläsartillägg'])
      const maskeraTypes = maskera['@graph'].map((n) => n['@type'])
      expect(maskeraTypes).toContain('SoftwareApplication')
      expect(maskeraTypes).toContain('SoftwareSourceCode')
      expect(maskeraTypes).toContain('CreativeWork')
      expect(maskeraTypes).toContain('WebPage')
      expect(maskeraTypes).toContain('BreadcrumbList')

      const projects = projectsJsonLd(t.meta.projects.schemaName, lang)
      const itemList = projects['@graph'].find((n) => n['@type'] === 'ItemList')
      expect(itemList && 'numberOfItems' in itemList ? itemList.numberOfItems : 0).toBe(
        selectedProjects.length,
      )
      for (const project of selectedProjects) {
        const rel = project.image.src[lang].slice(1)
        expect(existsSync(path.join(repoRoot, 'public', rel))).toBe(true)
      }

      const contact = contactJsonLd(t.meta.contact.schemaName, lang)
      const faqNode = contact['@graph'].find((n) => n['@type'] === 'FAQPage')
      expect(faqNode && 'mainEntity' in faqNode && Array.isArray(faqNode.mainEntity) ? faqNode.mainEntity.length : 0).toBe(
        t.contact.faq.length,
      )

      const about = aboutJsonLd(t.meta.about.schemaName, lang)
      expect(about['@graph'].map((n) => n['@type'])).toEqual(['Person', 'AboutPage', 'BreadcrumbList'])
      const aboutFounder = about['@graph'][0]
      expect(aboutFounder && '@id' in aboutFounder ? aboutFounder['@id'] : '').toBe(`${site}/#founder`)
      expect(aboutFounder && 'jobTitle' in aboutFounder ? aboutFounder.jobTitle : '').toBeTruthy()

      const privacy = privacyJsonLd(t.meta.privacy.schemaName, lang)
      expect(privacy['@graph'].map((n) => n['@type'])).toEqual(['WebPage', 'BreadcrumbList'])

      const sysCopy = lang === 'sv' ? systemsSvCopy : systemsEnCopy
      const systems = systemsWithoutApiJsonLd(t.meta.systemsWithoutApi.schemaName, lang, sysCopy.faq)
      expect(systems['@graph'].map((n) => n['@type'])).toEqual([
        'WebPage',
        'BreadcrumbList',
        'Service',
        'FAQPage',
      ])

      const mcpLangCopy = lang === 'sv' ? mcpSvCopy : mcpEnCopy
      const mcp = mcpIntegrationJsonLd(t.meta.mcpIntegration.schemaName, lang, mcpLangCopy.faq)
      expect(mcp['@graph'].map((n) => n['@type'])).toEqual([
        'WebPage',
        'BreadcrumbList',
        'Service',
        'FAQPage',
      ])

      const tool = feasibilityCheckJsonLd(t.meta.feasibilityCheck.schemaName, lang)
      expect(tool['@graph'].map((n) => n['@type'])).toEqual([
        'WebPage',
        'BreadcrumbList',
        'WebApplication',
      ])
    }
  })

  it('keeps public/llms.txt, public/manifest.webmanifest, and direct .md URL resolution consistent', () => {
    const llms = readFileSync(path.join(repoRoot, 'public/llms.txt'), 'utf8')
    for (const pair of Object.values(pagePaths)) {
      expect(llms).toContain(site + pair.sv)
      expect(llms).toContain(site + pair.en)
    }
    expect(llms).toContain(`${site}/llms-full.txt`)
    expect(llms).toContain(`${site}/sitemap.xml`)
    expect(llms).toContain(`${site}/.well-known/security.txt`)

    const manifest = JSON.parse(
      readFileSync(path.join(repoRoot, 'public/manifest.webmanifest'), 'utf8'),
    ) as { description: string; icons: Array<{ src: string }> }
    expect(manifest.description).toContain('äldre och slutna')
    for (const icon of manifest.icons) {
      expect(existsSync(path.join(repoRoot, 'public', icon.src.slice(1)))).toBe(true)
    }

    expect(markdownEndpointFile('/index.md')).toEqual({ file: 'index', canonicalPath: '/' })
    expect(markdownEndpointFile('/en.md')).toEqual({ file: 'en', canonicalPath: '/en' })
    expect(markdownEndpointFile('/en/index.md')).toEqual({ file: 'en', canonicalPath: '/en' })
    expect(markdownEndpointFile('/maskera.md')).toEqual({ file: 'maskera', canonicalPath: '/maskera' })
    expect(markdownEndpointFile('/en/projects.md')).toEqual({
      file: 'en/projects',
      canonicalPath: '/en/projects',
    })
    expect(markdownEndpointFile('/_pages/index.md')).toBeNull()
    expect(markdownEndpointFile('/../index.md')).toBeNull()
    expect(markdownEndpointFile('/MASKERA.md')).toBeNull()
    expect(estimateMarkdownTokens('hello world')).toBeGreaterThanOrEqual(3)
  })

  it('protects __root.tsx head, inline CSS, hydration priority, devtools gating, chunk boundaries, and a11y shell', () => {
    const rootSrc = readFileSync(path.join(repoRoot, 'src/routes/__root.tsx'), 'utf8')
    const headStart = rootSrc.indexOf('head: () => ({')
    const headEnd = rootSrc.indexOf('shellComponent:', headStart)
    expect(headStart).toBeGreaterThan(-1)
    expect(headEnd).toBeGreaterThan(headStart)
    const headBlock = rootSrc.slice(headStart, headEnd)

    // No canonical, og:image, title, description, manifest, or fetched favicon in root head.
    expect(
      headBlock,
      'Canonical links belong only in route pageHead(), never __root.tsx (duplicates fail Lighthouse SEO)',
    ).not.toContain("rel: 'canonical'")
    expect(
      headBlock,
      'og:image belongs only in route pageHead(), never __root.tsx (would merge into duplicates)',
    ).not.toContain("property: 'og:image'")
    expect(
      headBlock,
      'Root head must not set title or description (would leak onto 404; every route uses pageHead() and NotFound renders its own)',
    ).not.toMatch(/\{\s*title:|name:\s*'description'/)
    expect(
      headBlock,
      'Web app manifest must be linked after idle in useManifestLink(), never in root head links',
    ).not.toContain("rel: 'manifest'")
    expect(
      headBlock,
      'Favicon must stay an inline data URI, never a fetched /favicon.svg or /favicon.ico',
    ).not.toMatch(/href:\s*'\/favicon\.(?:svg|ico)'/)

    // Inline production CSS, dev-only stylesheet and devtools, prod-only beacon, inline SVG brand, a11y skip link, Organization contactPoint + address.
    expect(rootSrc, 'Production CSS must be inlined via styles.css?inline in __root.tsx').toContain(
      "from '../styles.css?inline'",
    )
    expect(rootSrc, 'Production CSS must render as inline <style>').toMatch(
      /import\.meta\.env\.PROD[\s\S]{0,120}<style\s+dangerouslySetInnerHTML/,
    )
    expect(rootSrc, 'Dev stylesheet link must be gated by import.meta.env.DEV').toMatch(
      /import\.meta\.env\.DEV\s*\?\s*\[\{\s*rel:\s*'stylesheet'/,
    )
    expect(rootSrc, 'TanStackDevtools must stay gated behind import.meta.env.DEV').toMatch(
      /import\.meta\.env\.DEV\s*&&\s*\(\s*<TanStackDevtools/,
    )
    expect(rootSrc, 'Cloudflare Web Analytics beacon must require PROD and token').toMatch(
      /import\.meta\.env\.PROD\s*&&\s*cloudflareBeaconToken/,
    )
    expect(rootSrc, 'Header brand must use inline <BrandSymbol>, never <img> in __root.tsx').not.toMatch(
      /<img\b/,
    )
    expect(rootSrc).toContain('<BrandSymbol')
    expect(rootSrc, 'Skip link must target #main').toContain('href="#main"')
    expect(rootSrc, 'Main landmark must have id="main"').toContain('<main id="main"')
    expect(headBlock, 'Root head must declare theme-color meta').toContain("name: 'theme-color'")
    expect(headBlock, 'Organization JSON-LD must keep contactPoint').toContain('contactPoint:')
    expect(headBlock, 'Organization JSON-LD must keep address').toContain('address:')

    // Root statically imports shared primitives so pages avoid extra RTT chunks; never imports heavy page-specific i18n bundles.
    expect(rootSrc).toContain("from '../i18n'")
    expect(rootSrc).toContain("from '../components/ui'")
    expect(rootSrc).toContain("from '../seo'")
    expect(
      rootSrc,
      'Do not import page-specific i18n bundles into __root.tsx (keep root chunk lean)',
    ).not.toMatch(/from\s+'\.\.\/i18n\/(?:maskera|systems|mcp|feasibility)'/)

    // Hydration priority rewrite stays active in build-static.ts and works as expected.
    const buildStaticSrc = readFileSync(path.join(repoRoot, 'scripts/build-static.ts'), 'utf8')
    expect(buildStaticSrc, 'scripts/build-static.ts must apply lowerHydrationPriority()').toContain(
      'lowerHydrationPriority(',
    )
    const sampleHtml =
      '<link rel="modulepreload" href="/assets/a.js"><script type="module" async="" src="/assets/b.js"></script>'
    const rewritten = lowerHydrationPriority(sampleHtml)
    expect(rewritten).toContain('<link rel="modulepreload" fetchpriority="low"')
    expect(rewritten).toContain('<script type="module" async="" fetchpriority="low"')
  })

  it('keeps single-source contact email, monochrome brand colors, IndexNow key, robots Content-Signal, bun-only lockfile, and no Lighthouse badge', () => {
    // Contact email lives only in src/seo.ts in code, and matches public/llms.txt + security.txt.
    const srcFiles = listTextFiles(path.join(repoRoot, 'src'))
    const emailOffenders = srcFiles
      .filter((f) => path.relative(repoRoot, f) !== 'src/seo.ts')
      .filter((f) => /[\w.+-]+@(?:joelhagvall|hagvall-labs)\.com/i.test(readFileSync(f, 'utf8')))
      .map((f) => path.relative(repoRoot, f))
    expect(
      emailOffenders,
      'Import contactEmail from src/seo.ts instead of hardcoding email addresses in src/',
    ).toEqual([])
    expect(readFileSync(path.join(repoRoot, 'public/llms.txt'), 'utf8')).toContain(contactEmail)
    expect(readFileSync(path.join(repoRoot, 'public/.well-known/security.txt'), 'utf8')).toContain(
      `mailto:${contactEmail}`,
    )

    // Monochrome cobalt symbol only (#1748D4 and #5B7CE4; retired turquoise stays gone).
    const brandSymbol = readFileSync(path.join(repoRoot, 'src/components/BrandSymbol.tsx'), 'utf8')
    const fills = [...brandSymbol.matchAll(/fill:\s*'(#[0-9A-Fa-f]{6})'/g)].map((m) =>
      (m[1] as string).toUpperCase(),
    )
    expect(fills.length).toBeGreaterThanOrEqual(3)
    expect([...new Set(fills)].sort()).toEqual(['#1748D4', '#5B7CE4'])
    const publicSymbol = readFileSync(
      path.join(repoRoot, 'public/brand/hagvall-labs-symbol.svg'),
      'utf8',
    )
    const svgFills = [...publicSymbol.matchAll(/fill="(#[0-9A-Fa-f]{6})"/g)].map((m) =>
      (m[1] as string).toUpperCase(),
    )
    expect([...new Set(svgFills)].sort()).toEqual(['#1748D4', '#5B7CE4'])

    // IndexNow script key matches public/<key>.txt.
    const indexNow = readFileSync(path.join(repoRoot, 'scripts/indexnow.sh'), 'utf8')
    const keyMatch = indexNow.match(/^key="([a-f0-9]+)"$/m)
    expect(keyMatch, 'Missing key="..." in scripts/indexnow.sh').not.toBeNull()
    const key = keyMatch?.[1] as string
    const keyFile = path.join(repoRoot, 'public', `${key}.txt`)
    expect(existsSync(keyFile), `Missing IndexNow key file public/${key}.txt`).toBe(true)
    expect(readFileSync(keyFile, 'utf8').trim()).toBe(key)

    // robots.txt declares Content-Signal.
    const robots = readFileSync(path.join(repoRoot, 'public/robots.txt'), 'utf8')
    expect(robots).toContain('Content-Signal: search=yes, ai-input=yes, ai-train=yes')

    // Neither home page nor footer displays Lighthouse scores or links.
    for (const rel of ['src/components/HomePage.tsx', 'src/routes/__root.tsx']) {
      const content = readFileSync(path.join(repoRoot, rel), 'utf8')
      expect(content, `${rel} must not display Lighthouse scores`).not.toContain(
        'lighthouse-scores.json',
      )
      expect(content, `${rel} must not link to Lighthouse Pages`).not.toContain(
        'joelhagvall.github.io/hagvall-labs',
      )
    }

    // Bun-only repository: no foreign package-manager lockfiles.
    for (const foreignLock of ['package-lock.json', 'yarn.lock', 'pnpm-lock.yaml']) {
      expect(
        existsSync(path.join(repoRoot, foreignLock)),
        `Use bun, never ${foreignLock}`,
      ).toBe(false)
    }
  })

  it('enforces the AGENTS.md byte budget ratchet and prevents unstructured docs prose creep', () => {
    const AGENTS_MD_BUDGET = 750
    const agentsBytes = Buffer.byteLength(
      readFileSync(path.join(repoRoot, 'AGENTS.md'), 'utf8'),
      'utf8',
    )
    expect(
      agentsBytes,
      `AGENTS.md grew to ${agentsBytes} B (budget <= ${AGENTS_MD_BUDGET} B). Encode new rules as types, lints, or tests instead of prose.`,
    ).toBeLessThanOrEqual(AGENTS_MD_BUDGET)

    const docsDir = path.join(repoRoot, 'docs')
    const docsMdFiles = existsSync(docsDir)
      ? listTextFiles(docsDir).filter((f) => f.endsWith('.md'))
      : []
    expect(
      docsMdFiles.map((f) => path.relative(repoRoot, f)),
      'Keep unstructured agent-facing markdown out of docs/; encode invariants in code or tests.',
    ).toEqual([])
  })
})
