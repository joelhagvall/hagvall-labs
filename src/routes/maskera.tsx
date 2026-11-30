import { createFileRoute } from '@tanstack/react-router'
import { MaskeraPage } from '../components/MaskeraPage'
import { maskeraJsonLd, pageHead } from '../seo'
import { copy } from '../i18n'
import { maskeraCopy } from '../i18n/maskera'

const t = copy.sv.meta.maskera
const features = [
  ...maskeraCopy.sv.products.map((p) => p.title),
  ...maskeraCopy.sv.detectGroups.flatMap((g) => Object.values(g.items)),
]

export const Route = createFileRoute('/maskera')({
  head: () =>
    pageHead({
      lang: 'sv',
      page: 'maskera',
      title: t.title,
      description: t.description,
      ogTitle: t.ogTitle,
      ogDescription: t.ogDescription,
      jsonLd: maskeraJsonLd(t.schemaDescription, 'sv', features),
    }),
  component: () => <MaskeraPage lang="sv" />,
})
