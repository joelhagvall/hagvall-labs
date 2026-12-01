import { Link } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'
import { feasibilityCopy } from '../i18n/feasibility'
import {
  defaultAnswers,
  evaluateFeasibility,
  type FeasibilityAnswers,
} from '../lib/feasibility'
import { contactEmail, pagePaths } from '../seo'
import type { Lang } from '../seo'
import {
  btnPrimary,
  btnSecondary,
  heroBody,
  heroInner,
  heroTitle,
  itemTitle,
  linkCobalt,
  pageBody,
  pageHero,
  pageSection,
  sectionTitle,
} from './ui'

type QuestionKey = keyof FeasibilityAnswers

const questionOrder: readonly QuestionKey[] = [
  'access',
  'mode',
  'data',
  'frequency',
  'terms',
  'dest',
]

export function FeasibilityCheckPage({ lang }: { lang: Lang }) {
  const t = feasibilityCopy[lang]
  const [answers, setAnswers] = useState<FeasibilityAnswers>(defaultAnswers)
  const [copied, setCopied] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )

  const result = evaluateFeasibility(answers)
  const verdict = t.verdicts[result.verdict]

  const summaryLines = [
    t.briefIntro,
    '',
    ...questionOrder.map((key) => {
      const q = t.questions[key]
      const chosen = answers[key]
      const optionLabel = q.options[chosen as keyof typeof q.options]
      return `- ${q.label} ${optionLabel}`
    }),
    '',
    `${t.resultTitle}: ${verdict.title}`,
    '',
    t.briefOutro,
  ]
  const briefText = summaryLines.join('\n')
  const mailtoHref = `mailto:${contactEmail}?subject=${encodeURIComponent(t.mailSubject)}&body=${encodeURIComponent(briefText)}`

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(briefText)
      setCopied(true)
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard unavailable: the summary text is selectable below.
    }
  }

  return (
    <>
      <section className={pageHero}>
        <div className={heroInner}>
          <h1 className={`${heroTitle} sm:text-5xl`}>{t.heroTitle}</h1>
          <p className={heroBody}>{t.heroBody}</p>
        </div>
      </section>

      <div className={pageBody}>
        <section className={pageSection}>
          <div className="grid gap-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start">
            <div>
              <h2 className={sectionTitle}>{t.formTitle}</h2>
              <div className="mt-8 space-y-8">
                {questionOrder.map((key) => {
                  const q = t.questions[key]
                  const entries = Object.entries(q.options) as Array<[string, string]>
                  return (
                    <fieldset key={key} className="m-0 border-0 p-0">
                      <legend className={itemTitle}>{q.label}</legend>
                      <div className="mt-3 grid gap-2">
                        {entries.map(([value, label]) => {
                          const checked = answers[key] === value
                          return (
                            <label
                              key={value}
                              className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-md border px-4 py-2.5 text-sm leading-snug transition-colors ${
                                checked
                                  ? 'border-ink bg-neutral-50 font-medium text-ink'
                                  : 'border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400'
                              }`}
                            >
                              <input
                                type="radio"
                                name={key}
                                value={value}
                                checked={checked}
                                onChange={() =>
                                  setAnswers((prev) => ({ ...prev, [key]: value }))
                                }
                                className="size-4 shrink-0 accent-ink"
                              />
                              <span>{label}</span>
                            </label>
                          )
                        })}
                      </div>
                    </fieldset>
                  )
                })}
              </div>
              <noscript>
                <p className="mt-8 text-sm text-neutral-600">{t.noJsNote}</p>
              </noscript>
            </div>

            {/* The page's one tinted surface: instant verdict, safeguards and
                copyable email brief, sticky on large screens. */}
            <aside className="rounded-md border border-neutral-200 bg-neutral-50 p-6 sm:p-8 lg:sticky lg:top-24">
              <div aria-live="polite">
                <p className="text-xs font-medium text-neutral-500">
                  {t.resultTitle}
                </p>
                <h2 className="mt-2 text-balance text-2xl font-semibold tracking-tight text-ink">
                  {verdict.title}
                </h2>
                <p className="mt-3 text-pretty leading-relaxed text-neutral-700">
                  {verdict.body}
                </p>
              </div>

              {result.safeguards.length > 0 && (
                <div className="mt-6 border-t border-neutral-200 pt-6">
                  <h3 className="text-sm font-semibold text-ink">
                    {t.safeguardsHeading}
                  </h3>
                  <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-neutral-700">
                    {result.safeguards.map((sg) => (
                      <li key={sg}>{t.safeguards[sg]}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="mt-6 border-t border-neutral-200 pt-6">
                <h3 className="text-sm font-semibold text-ink">
                  {t.linksHeading}
                </h3>
                <ul role="list" className="mt-3 space-y-2 text-sm">
                  <li>
                    <Link to={pagePaths.systemsWithoutApi[lang]} className={linkCobalt}>
                      {t.links.systems}
                    </Link>
                  </li>
                  {result.recommendMcp && (
                    <li>
                      <Link to={pagePaths.mcpIntegration[lang]} className={linkCobalt}>
                        {t.links.mcp}
                      </Link>
                    </li>
                  )}
                  {result.recommendMaskera && (
                    <li>
                      <Link to={pagePaths.maskera[lang]} className={linkCobalt}>
                        {t.links.maskera}
                      </Link>
                    </li>
                  )}
                  <li>
                    <Link to={pagePaths.projects[lang]} className={linkCobalt}>
                      {t.links.projects}
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="mt-6 border-t border-neutral-200 pt-6">
                <h3 className="text-sm font-semibold text-ink">
                  {t.briefHeading}
                </h3>
                <pre className="mt-3 max-h-48 overflow-auto whitespace-pre-wrap rounded-md border border-neutral-200 bg-white p-3 font-mono text-xs leading-relaxed text-neutral-700">
                  {briefText}
                </pre>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <a href={mailtoHref} className={btnPrimary}>
                    {t.openMailBtn}
                  </a>
                  <button type="button" onClick={onCopy} className={btnSecondary}>
                    <span aria-live="polite">
                      {copied ? t.copiedBriefBtn : t.copyBriefBtn}
                    </span>
                  </button>
                </div>
              </div>
            </aside>
          </div>
        </section>
      </div>
    </>
  )
}
