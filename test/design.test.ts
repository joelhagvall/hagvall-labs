import { describe, expect, it } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

/* Design, performance-CSS, animation, link, image, and copy hygiene guards
   (direction "A3"). Any regression here fails fast in bun test instead of
   relying on prose reminders. */
const root = path.resolve(import.meta.dir, '..')
const sources = [
  ...readdirSync(path.join(root, 'src/components'))
    .filter((f) => f.endsWith('.tsx'))
    .map((f) => path.join('src/components', f)),
  'src/routes/__root.tsx',
]
const read = (file: string) => readFileSync(path.join(root, file), 'utf8')

function walkFiles(dir: string, ext: RegExp): string[] {
  const out: string[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walkFiles(full, ext))
    else if (entry.isFile() && ext.test(entry.name)) out.push(full)
  }
  return out.sort()
}

// Strip JS line/block comments before scanning code lines so explanatory comments
// naming a banned utility do not trigger false positives.
function stripComments(src: string): string {
  return src.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' ')).replace(/\/\/[^\n]*/g, '')
}

// Lines matching `pattern`, as "file:line: text", for a readable failure.
function offenders(pattern: RegExp, allow?: RegExp) {
  return sources.flatMap((file) =>
    stripComments(read(file))
      .split('\n')
      .map((line, i) => ({ line, at: `${file}:${i + 1}` }))
      .filter(({ line }) => pattern.test(line) && !(allow && allow.test(line)))
      .map(({ line, at }) => `${at}: ${line.trim()}`),
  )
}

describe('design system guard', () => {
  it('uses rounded-md for surfaces and controls, never larger radii', () => {
    expect(
      offenders(/\brounded-(?:t-|b-)?(?:lg|xl|2xl|3xl|\[)/),
      'use rounded-md (6px), the one surface radius',
    ).toEqual([])
  })

  it('draws no pills: rounded-full only on circles, never on padded text', () => {
    expect(
      offenders(/\brounded-full\b/, /\b(?:size-\d|h-\d+ w-\d+)/),
      'rounded-full is for true circles (portrait, dots); buttons and chips use rounded-md',
    ).toEqual([])
  })

  it('writes shadows as flat @utility classes, never Tailwind shadow-* or shadow-[...]', () => {
    expect(
      offenders(/\bshadow-(?:\[|xs|sm|md|lg|xl|2xl)\b/),
      'use flat @utility classes (shadow-flat-sm/md/lg, shadow-stage) in styles.css so Tailwind --tw-shadow @property bloat never enters inline CSS',
    ).toEqual([])
  })

  it('bans large blur filters and Tailwind backdrop-blur utilities', () => {
    expect(
      offenders(/\b(?:blur-(?:xl|2xl|3xl)|backdrop-blur(?:-[a-z0-9[\]]+)?)\b/),
      'use flat colors, radial gradients, or .header-blur in styles.css instead of blur-xl+/backdrop-blur',
    ).toEqual([])
  })

  it('bans transition-all, button hover movement, and idle loop animation classes', () => {
    expect(
      offenders(/\btransition-all\b/),
      'list explicit transition properties (e.g. transition-colors or transition-[background-color])',
    ).toEqual([])
    expect(
      offenders(/\banimate-(?:pulse|spin|bounce|ping)\b/),
      'no idle loop animations (WCAG 2.2.2)',
    ).toEqual([])

    const uiSrc = stripComments(read('src/components/ui.tsx'))
    for (const name of ['btnPrimary', 'btnSecondary']) {
      const m = uiSrc.match(new RegExp(`export const ${name} =\\s*'([^']+)'`))
      expect(m, `Missing ${name} in src/components/ui.tsx`).not.toBeNull()
      const cls = m?.[1] ?? ''
      expect(cls, `${name} must not animate transform or move on hover/press`).not.toMatch(
        /\b(?:transition-transform|transition-all|hover:translate-|hover:-translate-|hover:scale-|active:translate-|active:scale-)\b/,
      )
    }
  })

  it('keeps the retired cobalt band recipes out of the code', () => {
    expect(
      offenders(/\b(?:heroBand|brandOnCobalt|\w+OnCobalt|on-cobalt|on-white)\b/),
      'pages open with pageHero/heroInner on white; cobalt is an accent',
    ).toEqual([])
  })

  it('keeps white text off light surfaces', () => {
    expect(
      offenders(/\btext-white(?:\/\d+)?\b/, /\bbg-(?:ink|cobalt)\b|<figcaption\b[^>]*text-white\/85/),
      'text-white only belongs on bg-ink/bg-cobalt (or the DemoStage figcaption); white heroes use neutral/ink text',
    ).toEqual([])
  })

  it('enforces explicit width/height/alt on every <img> and keeps DemoStage image/script-free', () => {
    const imgOffenders: string[] = []
    for (const file of sources) {
      const clean = stripComments(read(file))
      for (const m of clean.matchAll(/<img\b[\s\S]*?\/>/g)) {
        const tag = m[0]
        if (!/\bwidth=/.test(tag) || !/\bheight=/.test(tag) || !/\balt=/.test(tag)) {
          imgOffenders.push(`${file}: ${tag.replace(/\s+/g, ' ')}`)
        }
      }
    }
    expect(
      imgOffenders,
      'Every <img> must declare explicit width, height, and alt (alt="" if decorative)',
    ).toEqual([])

    const homeSrc = stripComments(read('src/components/HomePage.tsx'))
    const demoStart = homeSrc.indexOf('function DemoStage(')
    const demoEnd = homeSrc.indexOf('export function HomePage(', demoStart)
    expect(demoStart).toBeGreaterThan(-1)
    expect(demoEnd).toBeGreaterThan(demoStart)
    const demoBlock = homeSrc.slice(demoStart, demoEnd)
    expect(demoBlock, 'DemoStage must stay plain markup without <img> or <script>').not.toMatch(
      /<(?:img|script)\b/,
    )
  })

  it('uses TanStack Router <Link> for internal routes, never plain <a href="/...">', () => {
    const allowedStaticHrefs = new Set(['/sitemap.xml', '/llms.txt'])
    const badAnchors: string[] = []
    for (const file of sources) {
      const clean = stripComments(read(file))
      for (const m of clean.matchAll(/<a\b[^>]*\bhref=("([^"]*)"|'([^']*)'|\{([^}]*)\})[^>]*>/g)) {
        const staticHref = m[2] ?? m[3]
        if (staticHref !== undefined) {
          if (
            staticHref.startsWith('/') &&
            !allowedStaticHrefs.has(staticHref)
          ) {
            badAnchors.push(`${file}: <a href="${staticHref}">`)
          }
        } else if (m[4] && /\bpagePaths\b/.test(m[4])) {
          badAnchors.push(`${file}: <a href={${m[4]}}>`)
        }
      }
    }
    expect(
      badAnchors,
      'Use TanStack Router <Link> for internal page routes (<a> is only for external URLs, mailto:, #main, /sitemap.xml, /llms.txt)',
    ).toEqual([])
  })

  it('enforces styles.css source(".") scoping, focus/touch a11y, and reduced-motion compositor-only animations', () => {
    const css = stripComments(read('src/styles.css'))
    expect(css, 'src/styles.css must scope Tailwind scan to src/ with source(".")').toContain(
      '@import "tailwindcss" source(".");',
    )
    expect(css, 'src/styles.css must keep global :focus-visible outline').toContain(':focus-visible')
    expect(css, 'src/styles.css must keep touch-action: manipulation').toContain(
      'touch-action: manipulation',
    )

    // Every @keyframes block must only animate compositor-safe properties (opacity, transform).
    for (const kf of css.matchAll(/@keyframes\s+[\w-]+\s*\{([\s\S]*?\n\})/g)) {
      const props = [...(kf[1] ?? '').matchAll(/^\s*([a-z-]+)\s*:/gm)].map((m) => m[1] as string)
      const unsafe = props.filter((p) => p !== 'opacity' && p !== 'transform')
      expect(
        unsafe,
        '@keyframes must animate compositor-safe properties only (opacity, transform)',
      ).toEqual([])
    }

    // Every `animation:` property must live inside `@media (prefers-reduced-motion: no-preference)`.
    const withoutReducedMotionBlock = css.replace(
      /@media\s*\(prefers-reduced-motion:\s*no-preference\)\s*\{[\s\S]*?\n\}/g,
      '',
    )
    expect(
      withoutReducedMotionBlock,
      'Every CSS animation: rule must be gated inside @media (prefers-reduced-motion: no-preference)',
    ).not.toMatch(/\banimation\s*:/)
  })

  it('enforces copy punctuation and voice guards across i18n bundles', () => {
    const i18nFiles = walkFiles(path.join(root, 'src/i18n'), /\.json$/)
    expect(i18nFiles.length).toBeGreaterThanOrEqual(10)

    const issues: string[] = []
    const pluralCompanyVoice =
      /\b(?:we\s+(?:map|build|inspect|deliver|offer|develop|license|sell|provide|run|create|design|help|work|test|check|handle|integrate|automate)|our\s+(?:company|team|services|approach|process|product|products|work|method|clients)|vi\s+(?:kartlägger|bygger|testar|levererar|erbjuder|utvecklar|hjälper|arbetar|jobbar|granskar|skapar|kopplar|automatiserar)|vår\s+(?:tjänst|metod|process|produkt)|våra\s+(?:tjänster|produkter|kunder)|vårt\s+(?:bolag|företag|team))\b/i
    const customerVoiceKeys = new Set(['question', 'briefIntro', 'briefOutro', 'clear'])
    const nonContactCtaKeys = new Set(['projectsCta', 'ctaSecondary', 'toolCta', 'ctaVisit'])

    function checkStrings(node: unknown, rel: string, lang: 'sv' | 'en', keyPath: string, keyName: string) {
      if (typeof node === 'string') {
        if (!customerVoiceKeys.has(keyName) && pluralCompanyVoice.test(node)) {
          issues.push(
            `${rel} (${keyPath}): use first-person singular ("jag"/"I"), not plural company voice: "${node}"`,
          )
        }
        if (/cta/i.test(keyName) && !nonContactCtaKeys.has(keyName)) {
          const isMaskera = rel.includes('src/i18n/maskera/')
          const allowed = isMaskera
            ? lang === 'sv'
              ? ['Hör av dig']
              : ['Get in Touch']
            : lang === 'sv'
              ? ['Berätta om era system']
              : ['Tell Me About Your Systems']
          if (!allowed.includes(node)) {
            issues.push(
              `${rel} (${keyPath}): contact CTA must be ${allowed.map((s) => `"${s}"`).join(' or ')}, got "${node}"`,
            )
          }
        }
        return
      }
      if (Array.isArray(node)) {
        node.forEach((item, idx) => checkStrings(item, rel, lang, `${keyPath}[${idx}]`, keyName))
        return
      }
      if (node && typeof node === 'object') {
        for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
          checkStrings(v, rel, lang, `${keyPath}.${k}`, k)
        }
      }
    }

    for (const full of i18nFiles) {
      const rel = path.relative(root, full)
      const lang: 'sv' | 'en' = path.basename(full) === 'en.json' ? 'en' : 'sv'
      const content = readFileSync(full, 'utf8')
      if (content.includes("'")) {
        issues.push(`${rel}: contains straight apostrophe ('); use curly apostrophe (’)`)
      }
      if (content.includes('\u00B7')) {
        issues.push(`${rel}: contains middle dot (·)`)
      }
      if (content.includes('\u2192')) {
        issues.push(`${rel}: contains right arrow (→); use ↗ on external links only`)
      }
      if (/\b(?:enmansbolag|utvecklar,\s*licensierar\s+och\s+säljer)\b/i.test(content)) {
        issues.push(`${rel}: contains stiff corporate phrasing ("enmansbolag" / "utvecklar, licensierar och säljer")`)
      }
      checkStrings(JSON.parse(content), rel, lang, '$', '')
    }
    expect(issues).toEqual([])

    // Also keep middle dots out of TSX components, and keep → out of <Link>/<a> elements.
    expect(offenders(/\u00B7/), 'avoid middle-dot (·) separator strings').toEqual([])
    for (const file of sources) {
      const clean = stripComments(read(file))
      for (const m of clean.matchAll(/<(?:Link|a)\b[\s\S]*?<\/(?:Link|a)>/g)) {
        expect(
          m[0],
          `${file}: avoid → inside links (use ↗ on external links only)`,
        ).not.toContain('\u2192')
      }
    }
  })
})
