import { copy as translations } from '../i18n'
import { useEffect, useRef, useState } from 'react'
import { contactEmail } from '../seo'
import type { Lang } from '../seo'
import {
  btnPrimary,
  btnSecondary,
  heroBody,
  heroInner,
  heroTitle,
  itemBody,
  itemTitle,
  pageBody,
  pageHero,
  pageSection,
  sectionTitle,
  stepMarker,
} from './ui'

const copy = { sv: translations.sv.contact, en: translations.en.contact }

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
            <p className="text-sm font-medium text-neutral-500">
              {t.emailLabel}
            </p>
            <a
              href={`mailto:${contactEmail}`}
              className="mt-2 block break-all text-2xl font-semibold tracking-tight text-ink underline-offset-4 transition-colors hover:text-cobalt sm:text-3xl"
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
                <p className={itemBody}>{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className={pageSection}>
          <h2 className={sectionTitle}>{t.faqTitle}</h2>
          <dl className="mt-10 grid gap-10 md:grid-cols-2 md:gap-x-12 md:gap-y-10">
            {t.faq.map((item) => (
              <div key={item.question}>
                <dt className={itemTitle}>{item.question}</dt>
                <dd className={itemBody}>{item.answer}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </>
  )
}
