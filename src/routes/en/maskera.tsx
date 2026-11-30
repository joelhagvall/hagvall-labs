import { createFileRoute } from '@tanstack/react-router'
import { MaskeraPage } from '../../components/MaskeraPage'
import { maskeraJsonLd, pageHead } from '../../seo'
import { copy } from '../../i18n'
import { maskeraCopy } from '../../i18n/maskera'

const t = copy.en.meta.maskera
const features = [
  ...maskeraCopy.en.products.map((p) => p.title),
  ...maskeraCopy.en.detectGroups.flatMap((g) => Object.values(g.items)),
]

export const Route = createFileRoute('/en/maskera')({
  head: () =>
    pageHead({
      lang: 'en',
      page: 'maskera',
      title: t.title,
      description: t.description,
      ogTitle: t.ogTitle,
      ogDescription: t.ogDescription,
      jsonLd: maskeraJsonLd(t.schemaDescription, 'en', features),
    }),
  component: () => <MaskeraPage lang="en" />,
})
