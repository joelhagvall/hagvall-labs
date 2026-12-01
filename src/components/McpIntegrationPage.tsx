import { Link } from '@tanstack/react-router'
import { mcpCopy } from '../i18n/mcp'
import { pagePaths } from '../seo'
import type { Lang } from '../seo'
import {
  btnPrimary,
  btnSecondary,
  heroBody,
  heroInner,
  heroTitle,
  itemBody,
  itemTitle,
  linkCobalt,
  linkInk,
  pageBody,
  pageHero,
  pageSection,
  sectionTitle,
} from './ui'

export function McpIntegrationPage({ lang }: { lang: Lang }) {
  const t = mcpCopy[lang]

  return (
    <>
      <section className={pageHero}>
        <div className={heroInner}>
          <h1 className={`${heroTitle} sm:text-5xl`}>{t.heroTitle}</h1>
          <p className={heroBody}>{t.heroBody}</p>
          <div className="mt-10 flex flex-wrap items-center gap-3">
            <Link to={pagePaths.contact[lang]} className={btnPrimary}>
              {t.ctaPrimary}
            </Link>
            <Link to={pagePaths.projects[lang]} className={btnSecondary}>
              {t.ctaSecondary}
            </Link>
          </div>
        </div>
      </section>

      <div className={pageBody}>
        <section className={pageSection}>
          <h2 className={sectionTitle}>{t.offerTitle}</h2>
          {/* role="list": Safari drops list semantics under list-style: none. */}
          <ul role="list" className="mt-10 grid gap-10 sm:grid-cols-3 sm:gap-8">
            {t.offerItems.map((item) => (
              <li key={item.title}>
                <h3 className={itemTitle}>{item.title}</h3>
                <p className={itemBody}>{item.body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className={pageSection}>
          <div className="max-w-2xl">
            <h2 className={sectionTitle}>{t.safeguardsTitle}</h2>
            <p className="mt-5 text-pretty text-lg leading-relaxed text-neutral-600">
              {t.safeguardsIntro}
            </p>
          </div>
          <div className="mt-10 overflow-x-auto">
            <table className="w-full min-w-[36rem] border-collapse text-left text-sm leading-relaxed">
              <thead>
                <tr className="border-b border-ink">
                  <th scope="col" className="py-3 pr-6 font-semibold text-ink">
                    {t.safeguardsHeaders.control}
                  </th>
                  <th scope="col" className="py-3 pr-6 font-semibold text-ink">
                    {t.safeguardsHeaders.prevents}
                  </th>
                  <th scope="col" className="py-3 font-semibold text-ink">
                    {t.safeguardsHeaders.implementation}
                  </th>
                </tr>
              </thead>
              <tbody>
                {t.safeguardsRows.map((row) => (
                  <tr key={row.control} className="border-b border-neutral-200 align-top">
                    <th scope="row" className="py-4 pr-6 font-medium text-ink">
                      {row.control}
                    </th>
                    <td className="py-4 pr-6 text-pretty text-neutral-600">
                      {row.prevents}
                    </td>
                    <td className="py-4 text-pretty text-neutral-700">
                      {row.implementation}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* The page's one tinted surface: connects MCP consulting to live
            builds, Systems Without an API, Maskera and About. */}
        <section className="mx-auto w-full max-w-6xl px-6">
          <div className="rounded-md bg-neutral-50 p-6 sm:p-10">
            <h2 className={sectionTitle}>{t.proofTitle}</h2>
            <p className="mt-4 max-w-3xl text-pretty text-lg leading-relaxed text-neutral-700">
              {t.proofBodyBefore}
              <Link to={pagePaths.projects[lang]} className={linkCobalt}>
                {t.proofProjectsLink}
              </Link>
              {t.proofBodyMid1}
              <Link to={pagePaths.systemsWithoutApi[lang]} className={linkCobalt}>
                {t.proofSystemsLink}
              </Link>
              {t.proofBodyMid2}
              <Link to={pagePaths.maskera[lang]} translate="no" className={linkInk}>
                {t.proofMaskeraLink}
              </Link>
              {t.proofBodyAfter}
              <Link to={pagePaths.about[lang]} className={linkCobalt}>
                {t.proofAboutLink}
              </Link>
              {t.proofBodyEnd}
            </p>
          </div>
        </section>

        <section className={pageSection}>
          <h2 className={sectionTitle}>{t.faqTitle}</h2>
          <dl className="mt-10 grid gap-10 lg:grid-cols-3 lg:gap-8">
            {t.faq.map((item) => (
              <div key={item.question}>
                <dt className={itemTitle}>{item.question}</dt>
                <dd className={itemBody}>{item.answer}</dd>
              </div>
            ))}
          </dl>

          <p className="mt-16 max-w-2xl text-pretty text-lg leading-relaxed text-neutral-700">
            {t.closing}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link to={pagePaths.contact[lang]} className={btnPrimary}>
              {t.closingCta}
            </Link>
            <Link to={pagePaths.feasibilityCheck[lang]} className={btnSecondary}>
              {t.toolCta}
            </Link>
          </div>
        </section>
      </div>
    </>
  )
}
