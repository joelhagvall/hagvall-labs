import { copy } from './i18n'

export const site = 'https://hagvall-labs.com'

// Temporary until hello@hagvall-labs.com is live. Referenced everywhere the
// address appears in code; llms.txt carries it as prose, switch both together.
export const contactEmail = 'work@joelhagvall.com'

// Public profiles and open Maskera artifacts. Referenced by the pages,
// the footer and the JSON-LD so the URLs live in exactly one place.
export const founderLinks = {
  site: 'https://joelhagvall.com',
  linkedin: 'https://www.linkedin.com/in/joel-h%C3%A4gvall-810601147/',
  github: 'https://github.com/joelhagvall',
  huggingFace: 'https://huggingface.co/joelhagvall',
}

export const maskeraLinks = {
  github: 'https://github.com/joelhagvall/maskera',
  npm: 'https://www.npmjs.com/package/maskera',
  huggingFace: 'https://huggingface.co/joelhagvall/maskera-sv-ner',
}

// The product site in each page language: home and the plan comparison.
export const maskeraSite = {
  home: { sv: 'https://maskera.dev', en: 'https://maskera.dev/en' },
  services: { sv: 'https://maskera.dev/tjanster', en: 'https://maskera.dev/en/services' },
}

export const rundvySite = {
  home: { sv: 'https://rundvy.com/', en: 'https://rundvy.com/en/' },
}

// Published version of the maskera npm package, used in the
// SoftwareApplication JSON-LD. CI fails when npm has a newer one
// (scripts/check-maskera-version.ts), so bump it then.
export const maskeraVersion = '0.17.3'

// Size in MB (bytes / 1e6, rounded) of the shipped maskera-sv-ner q4 ONNX
// file, the figure maskera.dev shows. CI compares it with
// artifact.bytes in the maskera repo's docs/benchmark-release.json
// (scripts/check-maskera-version.ts), and a contract test requires every
// "NN MB" in the copy and llms.txt to match it, so bump it with a model
// release.
export const maskeraModelMb = 68

export const privacyUpdatedIso = '2026-10-22'

export const automatePostUrl = 'https://joelhagvall.com/blog/automate-everything'

export type Lang = 'sv' | 'en'

// Every page exists in both languages. This map is the single source of
// truth for the URL pairs: canonical/hreflang links, the language switcher
// and every internal link read from it.
export const pagePaths = {
  home: { sv: '/', en: '/en' },
  systemsWithoutApi: { sv: '/system-utan-api', en: '/en/systems-without-api' },
  mcpIntegration: { sv: '/mcp-integration', en: '/en/mcp-integration' },
  feasibilityCheck: { sv: '/verktyg/forstudie-koll', en: '/en/tools/feasibility-check' },
  maskera: { sv: '/maskera', en: '/en/maskera' },
  projects: { sv: '/projekt', en: '/en/projects' },
  contact: { sv: '/kontakt', en: '/en/contact' },
  privacy: { sv: '/integritet', en: '/en/privacy' },
  about: { sv: '/om', en: '/en/about' },
} as const

export type PageKey = keyof typeof pagePaths

export type ProjectKey = keyof typeof copy.sv.projects.items

export type SelectedProjectMeta = {
  key: ProjectKey
  url?: string
  properName?: boolean
  applicationCategory: string
  image: {
    src: Record<Lang, string>
    width: number
    height: number
  }
}

// Single source of truth for the five personal builds shown on ProjectsPage
// and published in the CollectionPage ItemList JSON-LD.
export const selectedProjects: readonly SelectedProjectMeta[] = [
  {
    key: 'webForms',
    applicationCategory: 'BusinessApplication',
    image: {
      src: {
        sv: '/projects/eneo-tvatt.webp',
        en: '/projects/eneo-tvatt.webp',
      },
      width: 1440,
      height: 977,
    },
  },
  {
    key: 'tillsynRadar',
    properName: true,
    applicationCategory: 'BusinessApplication',
    image: {
      src: {
        sv: '/projects/tillsyn-radar-sv.webp',
        en: '/projects/tillsyn-radar-en.webp',
      },
      width: 1440,
      height: 888,
    },
  },
  {
    key: 'regulatedMcp',
    applicationCategory: 'DeveloperApplication',
    image: {
      src: {
        sv: '/projects/eneo-mcp.webp',
        en: '/projects/eneo-mcp.webp',
      },
      width: 1440,
      height: 900,
    },
  },
  {
    key: 'localInbox',
    applicationCategory: 'UtilitiesApplication',
    image: {
      src: {
        sv: '/projects/local-inbox.webp',
        en: '/projects/local-inbox.webp',
      },
      width: 1120,
      height: 560,
    },
  },
  {
    key: 'jarvisPanel',
    url: 'https://github.com/joelhagvall/jarvis-panel',
    properName: true,
    applicationCategory: 'UtilitiesApplication',
    image: {
      src: {
        sv: '/projects/jarvis-panel.webp',
        en: '/projects/jarvis-panel.webp',
      },
      width: 1024,
      height: 600,
    },
  },
]

export function pageFromPath(pathname: string): PageKey {
  if (pathname.endsWith('/system-utan-api') || pathname.endsWith('/systems-without-api')) {
    return 'systemsWithoutApi'
  }
  if (pathname.endsWith('/mcp-integration')) return 'mcpIntegration'
  if (
    pathname.endsWith('/verktyg/forstudie-koll') ||
    pathname.endsWith('/tools/feasibility-check')
  ) {
    return 'feasibilityCheck'
  }
  if (pathname.endsWith('/maskera')) return 'maskera'
  if (pathname.endsWith('/projekt') || pathname.endsWith('/projects')) {
    return 'projects'
  }
  if (pathname.endsWith('/kontakt') || pathname.endsWith('/contact')) {
    return 'contact'
  }
  if (pathname.endsWith('/integritet') || pathname.endsWith('/privacy')) {
    return 'privacy'
  }
  if (pathname.endsWith('/om') || pathname.endsWith('/about')) return 'about'
  return 'home'
}

/** The full per-route head: title, description, robots, OG & Twitter cards,
    canonical + hreflang set and optional JSON-LD. Canonicals must come from
    here (route heads), never from __root.tsx, where they would merge into
    duplicates. */
const ogImageAlt: Record<Lang, string> = {
  sv: copy.sv.meta.socialAlt,
  en: copy.en.meta.socialAlt,
}

export function pageHead(opts: {
  lang: Lang
  page: PageKey
  title: string
  description: string
  ogTitle: string
  ogDescription: string
  jsonLd?: Record<string, unknown>
}) {
  const paths = pagePaths[opts.page]
  const other: Lang = opts.lang === 'sv' ? 'en' : 'sv'
  const locale: Record<Lang, string> = { sv: 'sv_SE', en: 'en_US' }
  const imageUrl = `${site}/brand/og-image-${opts.lang}.png`
  const imageAlt = ogImageAlt[opts.lang]
  return {
    meta: [
      { title: opts.title },
      { name: 'description', content: opts.description },
      {
        name: 'robots',
        content:
          'index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1',
      },
      { property: 'og:title', content: opts.ogTitle },
      { property: 'og:description', content: opts.ogDescription },
      { property: 'og:url', content: site + paths[opts.lang] },
      { property: 'og:locale', content: locale[opts.lang] },
      { property: 'og:locale:alternate', content: locale[other] },
      // Per-language social card (tagline in the page's language), generated
      // by scripts/build-brand.ts. Lives here, not in __root.tsx, so the two
      // never merge into duplicate og:image tags.
      { property: 'og:image', content: imageUrl },
      { property: 'og:image:type', content: 'image/png' },
      { property: 'og:image:width', content: '1200' },
      { property: 'og:image:height', content: '630' },
      { property: 'og:image:alt', content: imageAlt },
      { name: 'twitter:card', content: 'summary_large_image' },
      { name: 'twitter:title', content: opts.ogTitle },
      { name: 'twitter:description', content: opts.ogDescription },
      { name: 'twitter:image', content: imageUrl },
      { name: 'twitter:image:alt', content: imageAlt },
    ],
    links: [
      { rel: 'canonical', href: site + paths[opts.lang] },
      { rel: 'alternate', hrefLang: 'sv', href: site + paths.sv },
      { rel: 'alternate', hrefLang: 'en', href: site + paths.en },
      { rel: 'alternate', hrefLang: 'x-default', href: site + paths.sv },
      // The same URL also serves Markdown via content negotiation
      // (Accept: text/markdown, handled in worker/index.ts).
      {
        rel: 'alternate',
        type: 'text/markdown',
        href: site + paths[opts.lang],
      },
    ],
    ...(opts.jsonLd
      ? {
          scripts: [
            {
              type: 'application/ld+json',
              children: JSON.stringify(opts.jsonLd),
            },
          ],
        }
      : {}),
  }
}

// Structured data shared by the sv and en route variants: every page links
// into one connected Schema.org graph anchored on #organization, #website and
// #founder so search engines and AI systems resolve entities cleanly.

export const companyKnowsAbout = [
  'Legacy system integration',
  'Reverse engineering',
  'Custom API development',
  'Model Context Protocol (MCP)',
  'Workflow automation',
  'Swedish personal data masking',
  'GDPR data minimization',
  'AI agent integration',
] as const

export const founderSameAs = [
  founderLinks.site,
  founderLinks.linkedin,
  founderLinks.github,
  founderLinks.huggingFace,
] as const

function primaryImageNode(lang: Lang) {
  return {
    '@type': 'ImageObject',
    url: `${site}/brand/og-image-${lang}.png`,
    width: 1200,
    height: 630,
  }
}

function breadcrumbNode(page: Exclude<PageKey, 'home'>, lang: Lang) {
  const url = site + pagePaths[page][lang]
  const labels = copy[lang].meta.breadcrumbs
  return {
    '@type': 'BreadcrumbList',
    '@id': `${url}#breadcrumb`,
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: labels.home,
        item: site + pagePaths.home[lang],
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: labels[page],
        item: url,
      },
    ],
  }
}

function webPageNode(opts: {
  type: 'WebPage' | 'AboutPage' | 'ContactPage' | 'CollectionPage'
  page: PageKey
  lang: Lang
  name: string
  description: string
  extra?: Record<string, unknown>
}) {
  const url = site + pagePaths[opts.page][opts.lang]
  return {
    '@type': opts.type,
    '@id': `${url}#webpage`,
    url,
    name: opts.name,
    description: opts.description,
    inLanguage: opts.lang,
    isPartOf: { '@id': `${site}/#website` },
    about: { '@id': `${site}/#organization` },
    primaryImageOfPage: primaryImageNode(opts.lang),
    ...(opts.page !== 'home' ? { breadcrumb: { '@id': `${url}#breadcrumb` } } : {}),
    ...opts.extra,
  }
}

function founderNode(lang: Lang) {
  return {
    '@type': 'Person',
    '@id': `${site}/#founder`,
    name: 'Joel Hägvall',
    url: founderLinks.site,
    image: `${site}/joel-hagvall.webp`,
    jobTitle: copy[lang].home.aboutRole,
    worksFor: { '@id': `${site}/#organization` },
    homeLocation: {
      '@type': 'Place',
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Stockholm',
        addressCountry: 'SE',
      },
    },
    sameAs: [...founderSameAs],
    knowsLanguage: ['sv', 'en'],
    knowsAbout: [...companyKnowsAbout],
  }
}

/** WebSite + founder Person + WebPage + Services for the home pages. The
    Person shares the @id of the founder node in the Organization JSON-LD
    (__root.tsx), so the two merge into one entity that AI search can
    attribute Maskera and Hägvall Labs to. */
export function homeJsonLd(lang: Lang = 'sv') {
  const meta = copy[lang].meta.home
  const services = copy[lang].meta.services
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${site}/#website`,
        name: 'Hägvall Labs',
        alternateName: ['Hägvall Labs AB'],
        url: `${site}/`,
        description: copy[lang].meta.organization,
        inLanguage: ['sv', 'en'],
        publisher: { '@id': `${site}/#organization` },
      },
      founderNode(lang),
      webPageNode({
        type: 'WebPage',
        page: 'home',
        lang,
        name: meta.title,
        description: meta.description,
        extra: { mainEntity: { '@id': `${site}/#organization` } },
      }),
      ...services.map((service, index) => ({
        '@type': 'Service',
        '@id': `${site}${pagePaths.home[lang]}#service-${index + 1}`,
        url: `${site}${pagePaths.home[lang]}#services`,
        name: service.name,
        serviceType: service.serviceType,
        description: service.description,
        inLanguage: lang,
        provider: { '@id': `${site}/#organization` },
        areaServed: { '@type': 'Country', name: 'Sweden' },
      })),
    ],
  }
}

export function maskeraJsonLd(
  description: string,
  lang: Lang = 'sv',
  featureList?: string[],
) {
  // The same node maskera.dev declares, so the two sites describe one entity.
  const appId = 'https://maskera.dev/#app'
  const meta = copy[lang].meta.maskera
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'SoftwareApplication',
        '@id': appId,
        name: 'Maskera',
        applicationCategory: 'SecurityApplication',
        url: 'https://maskera.dev',
        installUrl: maskeraSite.home[lang],
        operatingSystem: 'Chrome, Edge, Firefox, Node.js',
        softwareRequirements: 'Chrome, Edge, Firefox or Node.js',
        softwareVersion: maskeraVersion,
        inLanguage: ['sv', 'en'],
        isAccessibleForFree: true,
        license: 'https://opensource.org/license/mit/',
        downloadUrl: maskeraLinks.npm,
        description,
        ...(featureList && featureList.length > 0 ? { featureList } : {}),
        sameAs: [maskeraLinks.github, maskeraLinks.npm, maskeraLinks.huggingFace],
        author: { '@id': `${site}/#organization` },
        publisher: { '@id': `${site}/#organization` },
      },
      {
        '@type': 'SoftwareSourceCode',
        '@id': maskeraLinks.github,
        name: 'Maskera source code',
        codeRepository: maskeraLinks.github,
        programmingLanguage: 'TypeScript',
        runtimePlatform: 'Node.js',
        license: 'https://opensource.org/license/mit/',
        targetProduct: { '@id': appId },
        author: { '@id': `${site}/#founder` },
      },
      {
        '@type': 'CreativeWork',
        '@id': maskeraLinks.huggingFace,
        name: 'maskera-sv-ner',
        url: maskeraLinks.huggingFace,
        inLanguage: 'sv',
        description:
          lang === 'sv'
            ? `Svensk NER-modell på ${maskeraModelMb} MB för lokal detektion av namn, platser, organisationer och gatuadresser i fri text.`
            : `${maskeraModelMb} MB Swedish NER model for local detection of names, places, organizations and street addresses in free text.`,
        creator: { '@id': `${site}/#founder` },
        publisher: { '@id': `${site}/#organization` },
        isPartOf: { '@id': appId },
      },
      webPageNode({
        type: 'WebPage',
        page: 'maskera',
        lang,
        name: meta.title,
        description: meta.description,
        extra: { mainEntity: { '@id': appId } },
      }),
      breadcrumbNode('maskera', lang),
    ],
  }
}

export function contactJsonLd(name: string, lang: Lang) {
  const url = site + pagePaths.contact[lang]
  const meta = copy[lang].meta.contact
  const faq = copy[lang].contact.faq
  return {
    '@context': 'https://schema.org',
    '@graph': [
      webPageNode({
        type: 'ContactPage',
        page: 'contact',
        lang,
        name,
        description: meta.description,
        extra: { mainEntity: { '@id': `${site}/#organization` } },
      }),
      breadcrumbNode('contact', lang),
      {
        '@type': 'FAQPage',
        '@id': `${url}#faq`,
        inLanguage: lang,
        isPartOf: { '@id': `${url}#webpage` },
        mainEntity: faq.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.answer,
          },
        })),
      },
    ],
  }
}

/** AboutPage for the origin story. mainEntity points at the founder node
    (Organization JSON-LD in __root.tsx), the person the text is by. */
export function aboutJsonLd(name: string, lang: Lang) {
  const meta = copy[lang].meta.about
  return {
    '@context': 'https://schema.org',
    '@graph': [
      founderNode(lang),
      webPageNode({
        type: 'AboutPage',
        page: 'about',
        lang,
        name,
        description: meta.description,
        extra: {
          mainEntity: { '@id': `${site}/#founder` },
          mentions: {
            '@type': 'Article',
            name: 'Automate Everything Possible',
            url: automatePostUrl,
            author: { '@id': `${site}/#founder` },
          },
        },
      }),
      breadcrumbNode('about', lang),
    ],
  }
}

export function projectsJsonLd(name: string, lang: Lang) {
  const url = site + pagePaths.projects[lang]
  const meta = copy[lang].meta.projects
  const items = copy[lang].projects.items
  return {
    '@context': 'https://schema.org',
    '@graph': [
      webPageNode({
        type: 'CollectionPage',
        page: 'projects',
        lang,
        name,
        description: meta.description,
        extra: {
          author: { '@id': `${site}/#founder` },
          mainEntity: { '@id': `${url}#projects` },
        },
      }),
      breadcrumbNode('projects', lang),
      {
        '@type': 'ItemList',
        '@id': `${url}#projects`,
        name,
        numberOfItems: selectedProjects.length,
        itemListElement: selectedProjects.map((project, index) => {
          const item = items[project.key]
          return {
            '@type': 'ListItem',
            position: index + 1,
            item: {
              '@type': 'SoftwareApplication',
              name: item.name,
              applicationCategory: project.applicationCategory,
              inLanguage: lang,
              description: `${item.problem} ${item.built} ${item.control}`,
              author: { '@id': `${site}/#founder` },
              image: {
                '@type': 'ImageObject',
                url: site + project.image.src[lang],
                width: project.image.width,
                height: project.image.height,
                caption: item.imageAlt,
              },
              ...(project.url ? { url: project.url } : {}),
            },
          }
        }),
      },
    ],
  }
}

export function privacyJsonLd(name: string, lang: Lang) {
  const meta = copy[lang].meta.privacy
  return {
    '@context': 'https://schema.org',
    '@graph': [
      webPageNode({
        type: 'WebPage',
        page: 'privacy',
        lang,
        name,
        description: meta.description,
        extra: { dateModified: privacyUpdatedIso },
      }),
      breadcrumbNode('privacy', lang),
    ],
  }
}

export function systemsWithoutApiJsonLd(
  name: string,
  lang: Lang,
  faq: ReadonlyArray<{ question: string; answer: string }>,
) {
  const url = site + pagePaths.systemsWithoutApi[lang]
  const meta = copy[lang].meta.systemsWithoutApi
  return {
    '@context': 'https://schema.org',
    '@graph': [
      webPageNode({
        type: 'WebPage',
        page: 'systemsWithoutApi',
        lang,
        name,
        description: meta.description,
        extra: { mainEntity: { '@id': `${url}#service` } },
      }),
      breadcrumbNode('systemsWithoutApi', lang),
      {
        '@type': 'Service',
        '@id': `${url}#service`,
        url,
        name,
        serviceType: lang === 'sv' ? 'Systemintegration utan API' : 'Legacy System Integration Without an API',
        description: meta.description,
        inLanguage: lang,
        provider: { '@id': `${site}/#organization` },
        areaServed: { '@type': 'Country', name: 'Sweden' },
      },
      {
        '@type': 'FAQPage',
        '@id': `${url}#faq`,
        inLanguage: lang,
        isPartOf: { '@id': `${url}#webpage` },
        mainEntity: faq.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.answer,
          },
        })),
      },
    ],
  }
}

export function mcpIntegrationJsonLd(
  name: string,
  lang: Lang,
  faq: ReadonlyArray<{ question: string; answer: string }>,
) {
  const url = site + pagePaths.mcpIntegration[lang]
  const meta = copy[lang].meta.mcpIntegration
  return {
    '@context': 'https://schema.org',
    '@graph': [
      webPageNode({
        type: 'WebPage',
        page: 'mcpIntegration',
        lang,
        name,
        description: meta.description,
        extra: { mainEntity: { '@id': `${url}#service` } },
      }),
      breadcrumbNode('mcpIntegration', lang),
      {
        '@type': 'Service',
        '@id': `${url}#service`,
        url,
        name,
        serviceType: lang === 'sv' ? 'MCP-integration och AI-adaptrar' : 'Model Context Protocol (MCP) Integration',
        description: meta.description,
        inLanguage: lang,
        provider: { '@id': `${site}/#organization` },
        areaServed: { '@type': 'Country', name: 'Sweden' },
      },
      {
        '@type': 'FAQPage',
        '@id': `${url}#faq`,
        inLanguage: lang,
        isPartOf: { '@id': `${url}#webpage` },
        mainEntity: faq.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.answer,
          },
        })),
      },
    ],
  }
}

export function feasibilityCheckJsonLd(name: string, lang: Lang) {
  const url = site + pagePaths.feasibilityCheck[lang]
  const meta = copy[lang].meta.feasibilityCheck
  return {
    '@context': 'https://schema.org',
    '@graph': [
      webPageNode({
        type: 'WebPage',
        page: 'feasibilityCheck',
        lang,
        name,
        description: meta.description,
        extra: { mainEntity: { '@id': `${url}#tool` } },
      }),
      breadcrumbNode('feasibilityCheck', lang),
      {
        '@type': 'WebApplication',
        '@id': `${url}#tool`,
        name,
        url,
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Web',
        inLanguage: lang,
        isAccessibleForFree: true,
        description: meta.description,
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'SEK',
        },
        author: { '@id': `${site}/#organization` },
        publisher: { '@id': `${site}/#organization` },
      },
    ],
  }
}
