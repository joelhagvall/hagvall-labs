// Shared page chrome: the class recipes every page uses. Statically imported by __root.tsx, so everything here is
// bundled into the always-loaded root chunk and never becomes a separate
// request near the LCP paint (see AGENTS.md). Keep it tiny; heavy
// page-specific pieces (MaskPreview, the icons) stay duplicated per page.

/* The design (direction "A3", 2026-11-30): a calm white page in ink and
   neutral grays, hairline rules, one corner radius (rounded-md, 6px) for
   every surface and control, and cobalt used sparingly as the accent: the
   symbol, the home page's demo stage and standalone links. No pills, no
   shadows on buttons, no colored bands. */

// Transitions list properties explicitly (never transition-all). Buttons
// change color only, they never move on hover or press.
export const btnPrimary =
  'group inline-flex items-center gap-2 rounded-md bg-ink px-5 py-2.5 text-sm font-medium text-white transition-[background-color] duration-200 hover:bg-black motion-reduce:transition-none'

export const btnSecondary =
  'group inline-flex items-center gap-2 rounded-md border border-neutral-300 bg-white px-5 py-2.5 text-sm font-medium text-ink transition-[background-color,border-color] duration-200 hover:border-neutral-400 hover:bg-neutral-50 motion-reduce:transition-none'

// The ↗ on external links, nudged outward when the parent .group is hovered.
// Only external links carry an arrow: it says "leaves the site", which an
// internal link never needs.
export const btnArrow =
  'transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-none'

// Every external link opens in a new tab so the site stays open behind it.
export const externalLinkProps = { target: '_blank', rel: 'noopener' } as const

// Inline text links: ink for links inside body copy, cobalt for standalone.
export const linkInk =
  'underline underline-offset-4 transition-colors hover:text-ink'

export const linkCobalt =
  'text-cobalt underline underline-offset-4 transition-colors hover:text-cobalt-deep'

// Standard section wrapper. Space separates sections; a hairline rule only
// where it groups content (the home page's closing pair).
export const pageSection = 'mx-auto w-full max-w-6xl px-6 py-14 sm:py-20'

/* Type scale, roughly a fourth (16 / 20 / 36 / 48 / 60): headings are set
   tight and large so the system font carries the hierarchy on its own,
   without cards doing it for them. Margins and the responsive h1 size stay
   with the caller (the home hero uses its own larger size, every other page
   sm:text-5xl). */

/* A kicker above a heading, only where it says something the heading does
   not (the policy name, the 404). Never letterspaced uppercase. */
export const kicker = 'text-sm font-medium text-neutral-500'

export const heroTitle =
  'max-w-3xl text-balance text-4xl font-semibold leading-[1.04] tracking-[-0.035em]'

export const heroBody =
  'mt-6 max-w-2xl text-pretty text-lg leading-relaxed text-neutral-600'

export const sectionTitle =
  'text-balance text-3xl font-semibold leading-tight tracking-[-0.025em] sm:text-4xl'

// The long-form privacy page's section headings.
export const sectionTitleSm =
  'text-balance text-2xl font-semibold tracking-tight'

// A titled item in a list (services, principles, steps): no card around it.
export const itemTitle = 'text-lg font-semibold tracking-tight'

export const itemBody = 'mt-2 text-pretty leading-relaxed text-neutral-600'

/** Every page opens with a white hero (pageHero, its inner container is
    heroInner) and continues in pageBody, which stretches (flex-1) so the
    footer sits at the bottom on tall screens. */
export const pageHero = 'bg-white'
export const heroInner = 'mx-auto w-full max-w-6xl px-6 pb-8 pt-14 md:pt-20'
export const pageBody = 'flex-1 bg-white'

// A numbered step in a real sequence (the pilot steps, the contact steps):
// a plain tabular number over a hairline, no circle.
export const stepMarker =
  'block border-t border-ink pt-4 text-sm font-medium tabular-nums text-neutral-500'
