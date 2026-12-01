import { createFileRoute } from '@tanstack/react-router'
import { FeasibilityCheckPage } from '../../../components/FeasibilityCheckPage'
import { feasibilityCheckJsonLd, pageHead } from '../../../seo'
import { copy } from '../../../i18n'

const t = copy.en.meta.feasibilityCheck

export const Route = createFileRoute('/en/tools/feasibility-check')({
  head: () =>
    pageHead({
      lang: 'en',
      page: 'feasibilityCheck',
      title: t.title,
      description: t.description,
      ogTitle: t.ogTitle,
      ogDescription: t.ogDescription,
      jsonLd: feasibilityCheckJsonLd(t.schemaName, 'en'),
    }),
  component: () => <FeasibilityCheckPage lang="en" />,
})
