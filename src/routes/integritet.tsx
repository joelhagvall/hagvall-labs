import { createFileRoute } from '@tanstack/react-router'
import { PrivacyPage } from '../components/PrivacyPage'
import { pageHead, privacyJsonLd } from '../seo'
import { copy } from '../i18n'

const t = copy.sv.meta.privacy

export const Route = createFileRoute('/integritet')({
  head: () =>
    pageHead({
      lang: 'sv',
      page: 'privacy',
      title: t.title,
      description: t.description,
      ogTitle: t.ogTitle,
      ogDescription: t.ogDescription,
      jsonLd: privacyJsonLd(t.schemaName, 'sv'),
    }),
  component: () => <PrivacyPage lang="sv" />,
})
