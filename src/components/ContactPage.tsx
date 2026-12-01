import { Link } from '@tanstack/react-router'
import { copy as translations } from '../i18n'
import { Fragment, useEffect, useRef, useState } from 'react'
import { contactEmail, pagePaths } from '../seo'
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
  stepMarker,
} from './ui'

const copy = { sv: translations.sv.contact, en: translations.en.contact }

/** Turns literal "Maskera" mentions in plain i18n strings into internal Links
    so the JSON stays plain text for FAQPage JSON-LD while the rendered page
    passes contextual link equity to /maskera. */
function linkMaskeraMentions(text: string, to: string) {
  const parts = text.split('Maskera')
  if (parts.length === 1) return text
  return parts.map((part, i) => (
    <Fragment key={i}>
      {i > 0 ? (
        <Link to={to} translate="no" className={linkInk}>
          Maskera
        </Link>
      ) : null}
      {part}
    </Fragment>
  ))
}

function CopyEmailButton({ label, copied }: { label: string; copied: string }) {
  const [isCopied, setIsCopied] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(contactEmail)
      setIsCopied(true)
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(() => setIsCopied(false), 2000)
    } catch {
      // Clipboard unavailable (permissions, insecure context): the address
      // is selectable text right next to the button, so fail silently.
    }
  }

  return (
    <button type="button" onClick={onCopy} className={btnSecondary}>
      <span aria-live="polite">{isCopied ? copied : label}</span>
    </button>
  )
}

export function ContactPage({ lang }: { lang: Lang }) {
  const t = copy[lang]

  return (
    <>
      {/* The invitation on the left, the address itself on the right. Same
          static headline rule as the other pages: nothing may delay the LCP
          paint. */}
      <section className={pageHero}>
        <div className={`${heroInner} grid gap-10 md:grid-cols-2 md:items-center md:gap-12`}>
          <div>
            <h1 className={`${heroTitle} sm:text-5xl`}>{t.title}</h1>
            <p className={heroBody}>{t.body}</p>
          </div>

          <div className="rounded-md border border-neutral-200 bg-neutral-50 p-6 sm:p-8">
            <a
              href={`mailto:${contactEmail}`}
              className="block break-all text-2xl font-semibold tracking-tight text-ink underline-offset-4 transition-colors hover:text-cobalt sm:text-3xl"
            >
              {contactEmail}
            </a>
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <CopyEmailButton label={t.copyBtn} copied={t.copiedBtn} />
              <a href={`mailto:${contactEmail}`} className={btnPrimary}>
                {t.openBtn}
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* What happens next is a real sequence, so it is an ordered list: the
          numbers carry the order (decorative, the <ol> carries it for
          assistive tech and the Markdown rendering). */}
      <div className={pageBody}>
        <section className={pageSection}>
          <h2 className={sectionTitle}>{t.stepsTitle}</h2>
          {/* role="list": Safari drops list semantics under list-style: none. */}
          <ol role="list" className="mt-10 grid gap-10 sm:grid-cols-3 sm:gap-8">
            {t.steps.map((step, i) => (
              <li key={step.title}>
                <span aria-hidden="true" className={stepMarker}>
                  {i + 1}
                </span>
                <h3 className={`mt-3 ${itemTitle}`}>{step.title}</h3>
                <p className={itemBody}>
                  {linkMaskeraMentions(step.body, pagePaths.maskera[lang])}
                </p>
              </li>
            ))}
          </ol>
        </section>

        <section className={pageSection}>
          <h2 className={sectionTitle}>{t.faqTitle}</h2>
          <dl className="mt-10 grid gap-10 lg:grid-cols-3 lg:gap-8">
            {t.faq.map((item) => (
              <div key={item.question}>
                <dt className={itemTitle}>{item.question}</dt>
                <dd className={itemBody}>
                  {linkMaskeraMentions(item.answer, pagePaths.maskera[lang])}
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-10 text-pretty text-neutral-600">
            {t.exploreBefore}
            <Link to={pagePaths.feasibilityCheck[lang]} className={linkCobalt}>
              {t.exploreTool}
            </Link>
            {t.exploreMid1}
            <Link to={pagePaths.projects[lang]} className={linkCobalt}>
              {t.exploreProjects}
            </Link>
            {t.exploreMid}
            <Link to={pagePaths.about[lang]} className={linkCobalt}>
              {t.exploreAbout}
            </Link>
            {t.exploreAfter}
          </p>
        </section>
      </div>
    </>
  )
}
