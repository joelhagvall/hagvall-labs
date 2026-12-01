import { createFileRoute } from '@tanstack/react-router'
import { FeasibilityCheckPage } from '../../components/FeasibilityCheckPage'
import { feasibilityCheckJsonLd, pageHead } from '../../seo'
import { copy } from '../../i18n'

const t = copy.sv.meta.feasibilityCheck

export const Route = createFileRoute('/verktyg/forstudie-koll')({
  head: () =>
    pageHead({
      lang: 'sv',
      page: 'feasibilityCheck',
      title: t.title,
      description: t.description,
      ogTitle: t.ogTitle,
      ogDescription: t.ogDescription,
      jsonLd: feasibilityCheckJsonLd(t.schemaName, 'sv'),
    }),
  component: () => <FeasibilityCheckPage lang="sv" />,
})
