import { createFileRoute } from '@tanstack/react-router'
import { SystemsWithoutApiPage } from '../components/SystemsWithoutApiPage'
import { pageHead, systemsWithoutApiJsonLd } from '../seo'
import { copy } from '../i18n'
import { systemsCopy } from '../i18n/systems'

const t = copy.sv.meta.systemsWithoutApi

export const Route = createFileRoute('/system-utan-api')({
  head: () =>
    pageHead({
      lang: 'sv',
      page: 'systemsWithoutApi',
      title: t.title,
      description: t.description,
      ogTitle: t.ogTitle,
      ogDescription: t.ogDescription,
      jsonLd: systemsWithoutApiJsonLd(t.schemaName, 'sv', systemsCopy.sv.faq),
    }),
  component: () => <SystemsWithoutApiPage lang="sv" />,
})
