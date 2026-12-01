import { createFileRoute } from '@tanstack/react-router'
import { McpIntegrationPage } from '../../components/McpIntegrationPage'
import { mcpIntegrationJsonLd, pageHead } from '../../seo'
import { copy } from '../../i18n'
import { mcpCopy } from '../../i18n/mcp'

const t = copy.en.meta.mcpIntegration

export const Route = createFileRoute('/en/mcp-integration')({
  head: () =>
    pageHead({
      lang: 'en',
      page: 'mcpIntegration',
      title: t.title,
      description: t.description,
      ogTitle: t.ogTitle,
      ogDescription: t.ogDescription,
      jsonLd: mcpIntegrationJsonLd(t.schemaName, 'en', mcpCopy.en.faq),
    }),
  component: () => <McpIntegrationPage lang="en" />,
})
