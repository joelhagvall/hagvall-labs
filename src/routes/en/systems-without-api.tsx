import { createFileRoute } from '@tanstack/react-router'
import { SystemsWithoutApiPage } from '../../components/SystemsWithoutApiPage'
import { pageHead, systemsWithoutApiJsonLd } from '../../seo'
import { copy } from '../../i18n'
import { systemsCopy } from '../../i18n/systems'

const t = copy.en.meta.systemsWithoutApi

export const Route = createFileRoute('/en/systems-without-api')({
  head: () =>
    pageHead({
      lang: 'en',
      page: 'systemsWithoutApi',
      title: t.title,
      description: t.description,
      ogTitle: t.ogTitle,
      ogDescription: t.ogDescription,
      jsonLd: systemsWithoutApiJsonLd(t.schemaName, 'en', systemsCopy.en.faq),
    }),
  component: () => <SystemsWithoutApiPage lang="en" />,
})
