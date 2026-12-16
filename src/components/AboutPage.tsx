import { copy as translations } from '../i18n'
import { Link } from '@tanstack/react-router'
import { automatePostUrl, pagePaths, rundvySite } from '../seo'
import type { Lang } from '../seo'
import {
  btnArrow,
  btnPrimary,
  externalLinkProps,
  heroBody,
  heroInner,
  heroTitle,
  itemBody,
  itemTitle,
  linkCobalt,
  linkInk,
  pageBody,
  pageHero,
  sectionTitleSm,
} from './ui'

const copy = { sv: translations.sv.about, en: translations.en.about }

export function AboutPage({ lang }: { lang: Lang }) {
  const t = copy[lang]

  return (
    <>
      {/* Static headline and intro, like every page: nothing
          may delay the LCP paint. */}
      <section className={pageHero}>
        <div className={heroInner}>
          <h1 className={`${heroTitle} sm:text-5xl`}>{t.title}</h1>
          <p className={heroBody}>{t.intro}</p>
        </div>
      </section>

      {/* Personal introduction, followed by working methods and projects. */}
      <div className={pageBody}>
        <article className="mx-auto w-full max-w-6xl px-6 py-16 *:max-w-3xl">
          <div className="space-y-6 text-pretty text-lg leading-relaxed text-neutral-700">
            {t.paragraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
            <p>
              <Link
                to={pagePaths.maskera[lang]}
                translate="no"
                className={linkInk}
              >
                Maskera
              </Link>
              {t.maskeraAfter}
            </p>
            <p>
              <a
                href={rundvySite.home[lang]}
                {...externalLinkProps}
                translate="no"
                className={`group ${linkInk}`}
              >
                Rundvy
                <span aria-hidden="true" className={`inline-block ${btnArrow}`}>
                  ↗
                </span>
              </a>
              {t.rundvyAfter}
            </p>
            <p>{t.solo}</p>
            <p>
              {t.postBefore}
              <a
                href={automatePostUrl}
                {...externalLinkProps}
                lang="en"
                className={`group ${linkInk}`}
              >
                Automate Everything Possible
                <span aria-hidden="true" className={`inline-block ${btnArrow}`}>
                  ↗
                </span>
              </a>
              {t.postAfter}
            </p>
          </div>

          <h2 className={`mt-16 ${sectionTitleSm}`}>{t.methodTitle}</h2>
          <ul role="list" className="mt-6 space-y-8">
            {t.methodItems.map((item) => (
              <li key={item.title}>
                <h3 className={itemTitle}>{item.title}</h3>
                <p className={itemBody}>{item.body}</p>
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-3 leading-relaxed">
            <Link to={pagePaths.systemsWithoutApi[lang]} className={linkCobalt}>
              {t.systemsLink}
            </Link>
            <Link to={pagePaths.mcpIntegration[lang]} className={linkCobalt}>
              {t.mcpLink}
            </Link>
          </div>
          <h2 className={`mt-12 ${sectionTitleSm}`}>{t.deliveryTitle}</h2>
          <p className={itemBody}>{t.deliveryBody}</p>

          <h2 className={`mt-16 ${sectionTitleSm}`}>{t.projectsTitle}</h2>
          <p className={itemBody}>{t.projectsIntro}</p>
          <p className="mt-4 leading-relaxed">
            <Link to={pagePaths.projects[lang]} className={linkCobalt}>
              {t.projectsCta}
            </Link>
          </p>

          <p className="mt-16 text-pretty text-lg leading-relaxed text-neutral-700">
            {t.closing}
          </p>
          <Link to={pagePaths.contact[lang]} className={`mt-8 ${btnPrimary}`}>
            {t.cta}
          </Link>
        </article>
      </div>
    </>
  )
}
