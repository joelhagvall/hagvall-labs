import { describe, expect, it } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

/* The design guard (direction "A3", AGENTS.md): one corner radius
   (rounded-md) for surfaces and controls, no pill shapes, no colored hero
   bands, and no arbitrary shadow utilities. Shadows written as
   `shadow-[...]` pull Tailwind's --tw-shadow @property chain into the
   inlined CSS (agent-checks.sh fails on it, but only after a full build);
   flat shadows are @utility classes in styles.css instead. */
const root = path.resolve(import.meta.dir, '..')
const sources = [
  ...readdirSync(path.join(root, 'src/components'))
    .filter((f) => f.endsWith('.tsx'))
    .map((f) => path.join('src/components', f)),
  'src/routes/__root.tsx',
]
const read = (file: string) => readFileSync(path.join(root, file), 'utf8')

// Lines matching `pattern`, as "file:line: text", for a readable failure.
function offenders(pattern: RegExp, allow?: RegExp) {
  return sources.flatMap((file) =>
    read(file)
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

  it('writes shadows as @utility classes, never shadow-[...]', () => {
    expect(
      offenders(/\bshadow-\[/),
      'add a flat @utility shadow-* in styles.css',
    ).toEqual([])
  })

  it('keeps the retired cobalt band recipes out of the code', () => {
    expect(
      offenders(/\b(?:heroBand|brandOnCobalt|\w+OnCobalt|on-cobalt|on-white)\b/),
      'pages open with pageHero/heroInner on white; cobalt is an accent (AGENTS.md)',
    ).toEqual([])
  })

  it('keeps white text off light surfaces', () => {
    expect(
      offenders(/\btext-white(?:\/\d+)?\b/, /\bbg-(?:ink|cobalt)\b|<figcaption\b[^>]*text-white\/85/),
      'text-white only belongs on bg-ink/bg-cobalt (or the DemoStage figcaption); white heroes use neutral/ink text',
    ).toEqual([])
  })
})
