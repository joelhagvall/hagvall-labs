import { copy as translations } from '../i18n'
import { useEffect, useRef, useState } from 'react'
import {
  HeadContent,
  Link,
  Outlet,
  Scripts,
  createRootRoute,
  useLocation,
  useRouter,
} from '@tanstack/react-router'
import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools'
import { TanStackDevtools } from '@tanstack/react-devtools'

import appCss from '../styles.css?url'
import appCssInline from '../styles.css?inline'
import {
  BRAND_PATHS,
  BRAND_VIEWBOX,
  BrandSymbol,
} from '../components/BrandSymbol'
import {
  btnPrimary,
  externalLinkProps,
  heroInner,
  heroTitle,
  kicker,
  linkInk,
  pageBody,
  pageHero,
} from '../components/ui'
import {
  companyKnowsAbout,
  contactEmail,
  founderLinks,
  founderSameAs,
  pageFromPath,
  pagePaths,
  rundvySite,
  site,
} from '../seo'
import type { Lang } from '../seo'

function useLang(): Lang {
  const pathname = useLocation({ select: (l) => l.pathname })
  return pathname === '/en' || pathname.startsWith('/en/') ? 'en' : 'sv'
}

/* Preload the small secondary routes (contact, privacy) as soon as the
   browser is idle after hydration. Waiting for pointerdown raced the click
   itself: the chunk started downloading at the moment of navigation, so on
   a slow connection the click felt dead until the page appeared. */
function useSecondaryRoutePreload(lang: Lang) {
  const router = useRouter()

  useEffect(() => {
    const preload = () => {
      void Promise.all([
        router.preloadRoute({ to: pagePaths.privacy[lang] }),
        router.preloadRoute({ to: pagePaths.contact[lang] }),
      ]).catch(() => undefined)
    }

    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(preload, { timeout: 2000 })
      return () => window.cancelIdleCallback(id)
    }
    const id = window.setTimeout(preload, 1000)
    return () => window.clearTimeout(id)
  }, [lang, router])
}

/* Links the web app manifest (makes the site installable) once the page is
   idle after load. A <link rel="manifest"> in the head makes Chrome fetch
   the manifest and then its icon at high priority while the page is still
   painting, and Lighthouse's simulation counts both as render-blocking.
   Chrome picks up a manifest link added later, and "Add to Home Screen"
   reads it long after load. */
function useManifestLink() {
  useEffect(() => {
    const add = () => {
      if (document.querySelector('link[rel="manifest"]')) return
      const link = document.createElement('link')
      link.rel = 'manifest'
      link.href = '/manifest.webmanifest'
      document.head.append(link)
    }
    const schedule = () => {
      if (typeof window.requestIdleCallback === 'function') {
        window.requestIdleCallback(add, { timeout: 3000 })
      } else {
        window.setTimeout(add, 1000)
      }
    }
    if (document.readyState === 'complete') schedule()
    else window.addEventListener('load', schedule, { once: true })
    return () => window.removeEventListener('load', schedule)
  }, [])
}

/* Scroll to the top before the new page is painted. The router's own
   scroll reset runs on onRendered, which waits for the React transition to
   settle: that is often a frame after the new matches were committed, so the
   next page was painted once at the old scroll position (the footer links
   sit at the bottom of a tall page) and then jumped to the top, a visible
   flash. onBeforeRouteMount fires in the layout effect of the commit that
   mounts the new matches, before paint. Only forward navigations are
   handled here: back/forward keep the router's cached-position restore, and
   resetScroll={false} links (the language switcher) keep their position.
   router._scroll.n is the router's internal resetScroll flag for the
   pending navigation (it was .next in router-core 1.171.15). */
function useEarlyScrollReset() {
  const router = useRouter()

  useEffect(() => {
    let action: string | undefined
    const unsubHistory = router.history.subscribe((event) => {
      action = event.action.type
    })
    const unsubRouter = router.subscribe('onBeforeRouteMount', (event) => {
      if (action !== 'PUSH' && action !== 'REPLACE') return
      if (!event.pathChanged || event.toLocation.hash || !router._scroll.n) {
        return
      }
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
    })
    return () => {
      unsubRouter()
      unsubHistory()
    }
  }, [router])
}

/* Header colors. One white frosted bar on every page: the page never
   changes color underneath it any more, so the bar does not either. */
const tone = {
  nav: 'text-neutral-600',
  hover: 'hover:text-ink',
  strong: 'text-ink',
  muted: 'text-neutral-500 hover:text-ink',
  faint: 'text-neutral-300',
}
// Data URI so the favicon costs no request; a fetched favicon landing near
// the LCP paint flips Lighthouse's simulated LCP a full RTT later. Built
// from the same paths as the rendered symbol.
const favicon =
  'data:image/svg+xml,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${BRAND_VIEWBOX}">` +
      BRAND_PATHS.map((p) => `<path fill="${p.fill}" d="${p.d}"/>`).join('') +
      '</svg>',
  )

const chrome = { sv: translations.sv.navigation, en: translations.en.navigation }

// Cloudflare Web Analytics site token (public by design). Only the Deploy
// workflow sets it, so local and CI builds never report visits.
const cloudflareBeaconToken: string | undefined = import.meta.env.VITE_CF_BEACON_TOKEN

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { name: 'theme-color', content: '#ffffff' },
      // No title or description here: every route sets its own through
      // pageHead(), and the 404 renders its own in its language (NotFound).
      { property: 'og:site_name', content: 'Hägvall Labs' },
      { property: 'og:type', content: 'website' },
    ],
    links: [
      ...(import.meta.env.DEV ? [{ rel: 'stylesheet', href: appCss }] : []),
      { rel: 'icon', type: 'image/svg+xml', href: favicon },
      // Not fetched during page load (only when saving to a home screen),
      // so unlike a fetched favicon it costs nothing in Lighthouse.
      {
        rel: 'apple-touch-icon',
        sizes: '180x180',
        href: '/apple-touch-icon.png',
      },
      // The web app manifest is linked after load instead (useManifestLink).
    ],
    scripts: [
      {
        type: 'application/ld+json',
        children: JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'Organization',
          '@id': site + '/#organization',
          name: 'Hägvall Labs',
          legalName: 'Hägvall Labs AB',
          alternateName: 'Hägvall Labs AB',
          iso6523Code: '0007:5595980110',
          identifier: {
            '@type': 'PropertyValue',
            propertyID: 'Swedish organisation number',
            value: '559598-0110',
          },
          url: site + '/',
          logo: {
            '@type': 'ImageObject',
            url: site + '/brand/hagvall-labs-symbol.svg',
            contentUrl: site + '/brand/hagvall-labs-symbol.svg',
            width: 512,
            height: 512,
          },
          image: site + '/brand/og-image-en.png',
          description: translations.en.meta.organization,
          email: contactEmail,
          numberOfEmployees: {
            '@type': 'QuantitativeValue',
            value: 1,
          },
          knowsLanguage: ['sv', 'en'],
          knowsAbout: [...companyKnowsAbout],
          areaServed: {
            '@type': 'Country',
            name: 'Sweden',
          },
          brand: [
            {
              '@type': 'Brand',
              '@id': 'https://maskera.dev/#brand',
              name: 'Maskera',
              url: 'https://maskera.dev',
            },
            {
              '@type': 'Brand',
              '@id': 'https://rundvy.com/#brand',
              name: 'Rundvy',
              url: 'https://rundvy.com/',
            },
          ],
          owns: [
            {
              '@id': 'https://maskera.dev/#app',
            },
            {
              '@id': 'https://rundvy.com/#service',
            },
          ],
          contactPoint: {
            '@type': 'ContactPoint',
            contactType: 'sales',
            email: contactEmail,
            url: site + pagePaths.contact.sv,
            availableLanguage: ['sv', 'en'],
          },
          founder: {
            '@type': 'Person',
            '@id': site + '/#founder',
            name: 'Joel Hägvall',
            url: founderLinks.site,
            sameAs: [...founderSameAs],
          },
          address: {
            '@type': 'PostalAddress',
            addressLocality: 'Stockholm',
            addressCountry: 'SE',
          },
        }),
      },
    ],
  }),
  shellComponent: RootDocument,
  component: RootLayout,
  notFoundComponent: NotFound,
})

// Switches language while staying on the current page.
function LangSwitch({ lang }: { lang: Lang }) {
  const pathname = useLocation({ select: (l) => l.pathname })
  const paths = pagePaths[pageFromPath(pathname)]
  const active = `transition-colors ${tone.strong}`
  const inactive = `transition-colors ${tone.muted}`
  return (
    <span className="flex items-center gap-1.5 text-xs font-semibold tracking-wide">
      <Link
        to={paths.sv}
        resetScroll={false}
        className={lang === 'sv' ? active : inactive}
        lang="sv"
      >
        SV
      </Link>
      <span aria-hidden="true" className={`transition-colors ${tone.faint}`}>
        /
      </span>
      <Link
        to={paths.en}
        resetScroll={false}
        className={lang === 'en' ? active : inactive}
        lang="en"
      >
        EN
      </Link>
    </span>
  )
}

function ProductsMenu({ lang }: { lang: Lang }) {
  const t = chrome[lang]
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const close = () => setOpen(false)
  const itemClass =
    'block rounded-md px-3 py-2 transition-colors hover:bg-neutral-50'

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((o) => !o)}
        className={`flex items-center gap-1 transition-colors ${tone.hover}`}
      >
        {/* Below sm the dropdown is the whole nav (Tjänster and the Kontakt
            pill are hidden there), so it announces itself as the menu. */}
        <span className="sm:hidden">{t.menu}</span>
        <span className="hidden sm:inline">{t.products}</span>
        <svg
          aria-hidden="true"
          width="10"
          height="10"
          viewBox="0 0 10 10"
          className={`transition-transform motion-reduce:transition-none ${open ? 'rotate-180' : ''}`}
        >
          <path
            d="M1.5 3.5 5 7l3.5-3.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      {open && (
        /* text-ink: the sm-only links have no color of their own and would
           inherit the header's muted nav color. */
        <div className="animate-menu absolute right-0 top-full z-20 mt-3 w-64 rounded-md border border-neutral-200 bg-white p-2 text-ink shadow-flat-lg">
          <Link
            to={pagePaths.maskera[lang]}
            onClick={close}
            className={itemClass}
          >
            <span translate="no" className="block font-medium text-ink">
              Maskera
            </span>
            <span className="block text-xs text-neutral-500">
              {t.maskeraDesc}
            </span>
          </Link>
          <a
            href={rundvySite.home[lang]}
            {...externalLinkProps}
            onClick={close}
            className={itemClass}
          >
            <span translate="no" className="block font-medium text-ink">
              Rundvy
            </span>
            <span className="block text-xs text-neutral-500">
              {t.rundvyDesc}
            </span>
          </a>
          <div className="mt-1 border-t border-neutral-200 pt-1 sm:hidden">
            <Link
              to={pagePaths.projects[lang]}
              onClick={close}
              className={itemClass}
            >
              {t.projects}
            </Link>
            <Link
              to={pagePaths.home[lang]}
              hash="services"
              onClick={close}
              className={itemClass}
            >
              {t.services}
            </Link>
            <Link
              to={pagePaths.contact[lang]}
              onClick={close}
              className={itemClass}
            >
              {t.contact}
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}

function Brand() {
  return (
    <span className="flex items-center gap-2.5">
      <BrandSymbol size={24} />
      <span
        translate="no"
        className="text-[15px] font-semibold tracking-[-0.01em] text-ink"
      >
        Hägvall Labs
      </span>
    </span>
  )
}

function RootLayout() {
  const lang = useLang()
  const t = chrome[lang]
  useSecondaryRoutePreload(lang)
  useEarlyScrollReset()
  useManifestLink()
  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])
  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:text-ink"
      >
        {t.skip}
      </a>
      {/* z-20 keeps the sticky bar above page content. */}
      <header className="header-blur sticky top-0 z-20 border-b border-neutral-200 bg-white/85">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-6">
          <Link to={pagePaths.home[lang]} aria-label={t.homeAria}>
            <Brand />
          </Link>
          <nav
            className={`flex items-center gap-6 text-sm transition-colors ${tone.nav}`}
          >
            <ProductsMenu lang={lang} />
            <Link
              to={pagePaths.projects[lang]}
              className={`hidden transition-colors sm:block ${tone.hover}`}
            >
              {t.projects}
            </Link>
            <Link
              to={pagePaths.home[lang]}
              hash="services"
              className={`hidden transition-colors sm:block ${tone.hover}`}
            >
              {t.services}
            </Link>
            <LangSwitch lang={lang} />
            <Link
              to={pagePaths.contact[lang]}
              className="font-medium text-ink underline-offset-4 transition-colors hover:underline max-sm:hidden"
            >
              {t.contact}
            </Link>
          </nav>
        </div>
      </header>

      <main id="main" className="flex flex-1 flex-col">
        <Outlet />
      </main>

      <footer className="border-t border-neutral-200 bg-white">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-6 py-10 text-sm text-neutral-500 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()}{' '}
            <span translate="no">Hägvall&nbsp;Labs&nbsp;AB</span>, {t.orgNr}{' '}
            <span translate="no">559598-0110</span>, Stockholm. {t.runBy}{' '}
            <a
              href="https://joelhagvall.com"
              {...externalLinkProps}
              className={linkInk}
            >
              Joel Hägvall
            </a>
            .
          </p>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <Link
              to={pagePaths.projects[lang]}
              preload="viewport"
              className="transition-colors hover:text-ink"
            >
              {t.projects}
            </Link>
            <a
              href={rundvySite.home[lang]}
              {...externalLinkProps}
              translate="no"
              className="transition-colors hover:text-ink"
            >
              Rundvy
            </a>
            <Link
              to={pagePaths.about[lang]}
              preload="viewport"
              className="transition-colors hover:text-ink"
            >
              {t.about}
            </Link>
            <Link
              to={pagePaths.privacy[lang]}
              preload="viewport"
              className="transition-colors hover:text-ink"
            >
              {t.privacy}
            </Link>
            <Link
              to={pagePaths.contact[lang]}
              preload="viewport"
              className="transition-colors hover:text-ink"
            >
              {t.contact}
            </Link>
            <a
              href={`mailto:${contactEmail}`}
              className="transition-colors hover:text-ink"
            >
              {contactEmail}
            </a>
          </div>
        </div>
      </footer>
    </div>
  )
}

const notFoundCopy = {
  sv: {
    title: 'Sidan finns inte.',
    metaTitle: 'Sidan finns inte | Hägvall Labs',
    metaDescription: 'Sidan finns inte. Hitta vidare via startsidan, sitemap.xml eller llms.txt.',
    cta: 'Till startsidan',
    next: 'Leta vidare här:',
    pages: {
      home: 'Startsidan',
      systemsWithoutApi: 'System utan API',
      mcpIntegration: 'MCP-integration',
      feasibilityCheck: 'Förstudie-koll',
      maskera: 'Maskera',
      projects: 'Projekt',
      about: 'Om',
      contact: 'Kontakt',
      privacy: 'Integritet',
    },
    agents: 'För sökmotorer och agenter:',
    and: 'och',
  },
  en: {
    title: 'Page Not Found.',
    metaTitle: 'Page Not Found | Hägvall Labs',
    metaDescription: 'Page not found. Continue from the home page, sitemap.xml or llms.txt.',
    cta: 'Back to Home',
    next: 'Where to look next:',
    pages: {
      home: 'Home',
      systemsWithoutApi: 'Systems Without an API',
      mcpIntegration: 'MCP Integration',
      feasibilityCheck: 'Feasibility Check',
      maskera: 'Maskera',
      projects: 'Projects',
      about: 'About',
      contact: 'Contact',
      privacy: 'Privacy',
    },
    agents: 'For crawlers and agents:',
    and: 'and',
  },
}

// The 404 keeps its real status (the router sets it) and points at the pages
// that do exist, plus the sitemap and llms.txt, so a visitor or an agent can
// recover instead of guessing. The Markdown representation (see
// scripts/build-static.ts) is derived from this same markup.
function NotFound() {
  const lang = useLang()
  const t = notFoundCopy[lang]
  const pages = Object.keys(t.pages) as Array<keyof typeof t.pages>
  return (
    <>
      <section className={pageHero}>
        <div className={heroInner}>
          {/* No route head matches a 404, so its title, description and robots
              directive are rendered here; React hoists them into <head>. */}
          <title>{t.metaTitle}</title>
          <meta name="description" content={t.metaDescription} />
          <meta name="robots" content="noindex, follow" />
          <p className={`mb-4 ${kicker}`}>404</p>
          <h1 className={`${heroTitle} sm:text-5xl`}>{t.title}</h1>
          <Link to={pagePaths.home[lang]} className={`mt-10 ${btnPrimary}`}>
            {t.cta}
          </Link>
        </div>
      </section>
      <div className={pageBody}>
        <div className="mx-auto w-full max-w-6xl px-6 py-16">
          <h2 className="text-sm font-medium text-neutral-500">{t.next}</h2>
          <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm">
            {pages.map((page) => (
              <li key={page}>
                <Link to={pagePaths[page][lang]} className={linkInk}>
                  {t.pages[page]}
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-xs text-neutral-500">
            {t.agents}{' '}
            <a href="/sitemap.xml" className={linkInk}>
              sitemap.xml
            </a>
            {` ${t.and} `}
            <a href="/llms.txt" className={linkInk}>
              llms.txt
            </a>
          </p>
        </div>
      </div>
    </>
  )
}

function RootDocument({ children }: { children: React.ReactNode }) {
  const lang = useLang()
  return (
    <html lang={lang}>
      <head>
        {import.meta.env.PROD && (
          <style dangerouslySetInnerHTML={{ __html: appCssInline }} />
        )}
        <HeadContent />
        {import.meta.env.PROD && cloudflareBeaconToken && (
          <script
            defer
            src="https://static.cloudflareinsights.com/beacon.min.js"
            data-cf-beacon={JSON.stringify({ token: cloudflareBeaconToken })}
          />
        )}
      </head>
      <body className="bg-white text-ink antialiased">
        {children}
        {import.meta.env.DEV && (
          <TanStackDevtools
            config={{ position: 'bottom-right' }}
            plugins={[
              {
                name: 'Tanstack Router',
                render: <TanStackRouterDevtoolsPanel />,
              },
            ]}
          />
        )}
        <Scripts />
      </body>
    </html>
  )
}
