import { createFileRoute } from '@tanstack/react-router'
import { PrivacyPage } from '../../components/PrivacyPage'
import { pageHead, privacyJsonLd } from '../../seo'
import { copy } from '../../i18n'

const t = copy.en.meta.privacy

export const Route = createFileRoute('/en/privacy')({
  head: () =>
    pageHead({
      lang: 'en',
      page: 'privacy',
      title: t.title,
      description: t.description,
      ogTitle: t.ogTitle,
      ogDescription: t.ogDescription,
      jsonLd: privacyJsonLd(t.schemaName, 'en'),
    }),
  component: () => <PrivacyPage lang="en" />,
})
