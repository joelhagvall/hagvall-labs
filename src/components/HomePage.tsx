import { Link } from '@tanstack/react-router'
import { founderLinks, pagePaths } from '../seo'
import type { Lang } from '../seo'
import { copy } from '../i18n'
import {
  btnPrimary,
  btnSecondary,
  externalLinkProps,
  heroTitle,
  itemBody,
  itemTitle,
  linkCobalt,
  linkInk,
  pageBody,
  pageHero,
  pageSection,
  sectionTitle,
  stepMarker,
} from './ui'

/* Screenshots for the three builds, in buildsItems order. They sit far
   below the fold on every viewport and load lazily, so they never touch
   LCP. The alt texts are the Projects page's, the same images. */
const buildShots = [
  { project: 'webForms', src: { sv: '/projects/eneo-tvatt.webp', en: '/projects/eneo-tvatt.webp' }, width: 1440, height: 977 },
  { project: 'tillsynRadar', src: { sv: '/projects/tillsyn-radar-sv.webp', en: '/projects/tillsyn-radar-en.webp' }, width: 1440, height: 888 },
  { project: 'localInbox', src: { sv: '/projects/local-inbox.webp', en: '/projects/local-inbox.webp' }, width: 1120, height: 560 },
] as const

/** The hero's demo: a legacy Web Forms booking step next to the MCP calls
    that replace it, on the one cobalt surface of the site. Plain markup,
    no image and no form controls (it is an illustration, nothing here is
    interactive), so it paints with the text and costs no request. */
function DemoStage({ lang }: { lang: Lang }) {
  const d = copy[lang].home.demo
  return (
    <figure
      aria-label={d.label}
      className="m-0 overflow-hidden rounded-md bg-cobalt px-4 pt-6 sm:px-10 sm:pt-10 lg:px-14 lg:pt-12"
    >
      <figcaption className="mb-5 max-w-2xl text-pretty text-sm leading-relaxed text-white/85 sm:text-[15px]">
        {d.note}
      </figcaption>
      <div className="rounded-t-md bg-white text-ink shadow-stage">
        <div
          aria-hidden="true"
          className="flex items-center gap-2 border-b border-neutral-200 px-4 py-2.5 font-mono text-xs text-neutral-500"
        >
          <span className="size-2 rounded-full bg-neutral-200" />
          <span className="size-2 rounded-full bg-neutral-200" />
          <span className="mr-1 size-2 rounded-full bg-neutral-200" />
          {d.url}
        </div>
        <div className="grid md:grid-cols-2">
          <div className="px-5 pb-8 pt-5 sm:px-7">
            <p className="mb-3.5 text-xs font-medium text-neutral-500">{d.before}</p>
            {/* An old-school Web Forms step, drawn in its own period style. */}
            <div className="border border-neutral-300 font-[Tahoma,Verdana,sans-serif] text-xs">
              <p className="border-b border-neutral-300 bg-neutral-200 px-2 py-1.5 font-bold">
                {d.formTitle}
              </p>
              <dl className="m-0 grid gap-2 px-2 py-2.5">
                {d.fields.map((field) => (
                  <div key={field.label} className="flex items-center justify-between gap-2">
                    <dt>{field.label}</dt>
                    <dd className="m-0 w-32 border border-neutral-400 bg-white px-1 py-0.5">
                      {field.value}
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="px-2 text-[11px] text-neutral-600">{d.hint}</p>
              <p className="flex justify-end px-2 pb-2.5 pt-2">
                <span className="border border-neutral-500 bg-neutral-100 px-3 py-0.5">
                  {d.next}
                </span>
              </p>
            </div>
          </div>
          <div className="border-t border-neutral-200 bg-neutral-50 px-5 pb-8 pt-5 sm:px-7 md:border-l md:border-t-0">
            <p className="mb-3.5 text-xs font-medium text-neutral-500">{d.after}</p>
            <pre className="m-0 whitespace-pre-wrap font-mono text-[13px] leading-[1.75]">
              {d.calls.map((c, i) => (
                <code key={c.call} className="block">
                  {i > 0 ? '\n' : ''}
                  <span className="font-semibold">{c.call}</span>({c.args})
                  {c.result.map((line) => (
                    <span key={line} className="block text-neutral-600">
                      → {line}
                    </span>
                  ))}
                </code>
              ))}
            </pre>
          </div>
        </div>
      </div>
    </figure>
  )
}

export function HomePage({ lang }: { lang: Lang }) {
  const t = copy[lang].home
  const projects = copy[lang].projects.items

  return (
    <>
      <section className={pageHero}>
        <div className="mx-auto grid w-full max-w-6xl gap-8 px-6 pb-12 pt-14 md:pt-20 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-end lg:gap-14">
          <h1 className={`${heroTitle} sm:text-5xl lg:text-6xl`}>{t.heroTitle}</h1>
          <div>
            <p className="max-w-xl text-pretty leading-relaxed text-neutral-600 sm:text-lg">{t.heroBody}</p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link to={pagePaths.contact[lang]} className={btnPrimary}>
                {t.ctaPrimary}
              </Link>
              <Link to={pagePaths.projects[lang]} className={btnSecondary}>
                {t.ctaSecondary}
              </Link>
            </div>
          </div>
        </div>
        <div className="mx-auto w-full max-w-6xl px-6">
          <DemoStage lang={lang} />
        </div>
      </section>

      <div className={pageBody}>
        <section className={pageSection}>
          <div className="max-w-2xl">
            <h2 className={sectionTitle}>{t.buildsTitle}</h2>
            <p className="mt-5 text-pretty text-lg leading-relaxed text-neutral-600">
              {t.buildsBody}
            </p>
          </div>
          {/* role="list": Safari drops list semantics under list-style: none. */}
          <ul role="list" className="mt-12 grid gap-12 md:grid-cols-3 md:gap-8">
            {t.buildsItems.map((item, index) => {
              const shot = buildShots[index]
              return (
                <li key={item.title}>
                  {shot ? (
                    <img
                      src={shot.src[lang]}
                      alt={projects[shot.project].imageAlt}
                      width={shot.width}
                      height={shot.height}
                      loading="lazy"
                      decoding="async"
                      className="aspect-[16/10] w-full rounded-md border border-neutral-200 object-cover object-left-top"
                    />
                  ) : null}
                  <h3 className={`mt-5 ${itemTitle}`}>{item.title}</h3>
                  <p className={itemBody}>{item.body}</p>
                </li>
              )
            })}
          </ul>
          <div className="mt-12 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link to={pagePaths.projects[lang]} className={btnSecondary}>
              {t.buildsLink}
            </Link>
            <Link to={pagePaths.systemsWithoutApi[lang]} className={linkCobalt}>
              {t.buildsGuideLink}
            </Link>
          </div>
        </section>

        {/* The product next to the services: a real extension capture
            (public/maskera/, copied from the maskera repo's capture:hero
            output). Both languages show the Swedish example, like the
            Maskera page: the product masks Swedish data. Below the fold,
            so the lazy image never touches LCP. */}
        <section
          className={`${pageSection} grid gap-10 md:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] md:items-center md:gap-14`}
        >
          <div>
            <h2 className={sectionTitle}>{t.maskeraTitle}</h2>
            <p className="mt-5 text-pretty text-lg leading-relaxed text-neutral-600">
              {t.maskeraBody}
            </p>
            <p className="mt-4 text-pretty leading-relaxed text-neutral-600">
              {t.maskeraMore}
            </p>
            <Link to={pagePaths.maskera[lang]} className={`mt-8 ${btnSecondary}`}>
              {t.maskeraLink}
            </Link>
          </div>
          <figure className="m-0">
            <img
              src="/maskera/extension-preview-1368.webp"
              srcSet="/maskera/extension-preview-660.webp 660w, /maskera/extension-preview-1368.webp 1368w"
              sizes="(min-width: 1024px) 640px, (min-width: 768px) 60vw, 100vw"
              alt={t.maskeraImageAlt}
              width={1368}
              height={834}
              loading="lazy"
              decoding="async"
              className="w-full rounded-md border border-neutral-200"
            />
            <figcaption className="mt-3 text-sm text-neutral-600">
              {t.maskeraCaption}
            </figcaption>
          </figure>
        </section>

        <section id="services" className={`${pageSection} scroll-mt-20`}>
          <h2 className={sectionTitle}>{t.pilotTitle}</h2>
          <p className="mt-5 max-w-2xl text-pretty text-lg leading-relaxed text-neutral-600">
            {t.pilotIntro}
          </p>
          <ol role="list" className="mt-10 grid gap-10 sm:grid-cols-3 sm:gap-8">
            {t.pilotSteps.map((step, index) => (
              <li key={step.title}>
                <span aria-hidden="true" className={stepMarker}>
                  {index + 1}
                </span>
                <h3 className={`mt-3 ${itemTitle}`}>{step.title}</h3>
                <p className={itemBody}>{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className={pageSection}>
          <div className="grid gap-8 border-t border-ink pt-10 md:grid-cols-2 md:gap-14">
            <div>
              <h2 className={sectionTitle}>{t.aboutTitle}</h2>
              <p className="mt-5 max-w-xl text-pretty text-lg leading-relaxed text-neutral-600">
                {t.aboutP1}
              </p>
              <p className="mt-4 leading-relaxed">
                <Link to={pagePaths.about[lang]} className={linkCobalt}>
                  {t.aboutMore}
                </Link>
              </p>
            </div>
            <div className="flex flex-col gap-6 md:pt-2">
              <div className="flex items-center gap-4">
                <img
                  src="/joel-hagvall.webp"
                  alt="Joel Hägvall"
                  width={64}
                  height={64}
                  loading="lazy"
                  decoding="async"
                  className="size-16 shrink-0 rounded-full object-cover"
                />
                <div>
                  <p className="font-medium">
                    <a
                      href={founderLinks.site}
                      {...externalLinkProps}
                      className={linkInk}
                      translate="no"
                    >
                      Joel Hägvall
                    </a>
                  </p>
                  <p className="text-sm text-neutral-600">{t.aboutRole}</p>
                </div>
              </div>
              <Link to={pagePaths.contact[lang]} className={`self-start ${btnPrimary}`}>
                {t.aboutCta}
              </Link>
            </div>
          </div>
        </section>
      </div>
    </>
  )
}
