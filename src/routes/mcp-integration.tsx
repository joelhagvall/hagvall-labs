import { createFileRoute } from '@tanstack/react-router'
import { McpIntegrationPage } from '../components/McpIntegrationPage'
import { mcpIntegrationJsonLd, pageHead } from '../seo'
import { copy } from '../i18n'
import { mcpCopy } from '../i18n/mcp'

const t = copy.sv.meta.mcpIntegration

export const Route = createFileRoute('/mcp-integration')({
  head: () =>
    pageHead({
      lang: 'sv',
      page: 'mcpIntegration',
      title: t.title,
      description: t.description,
      ogTitle: t.ogTitle,
      ogDescription: t.ogDescription,
      jsonLd: mcpIntegrationJsonLd(t.schemaName, 'sv', mcpCopy.sv.faq),
    }),
  component: () => <McpIntegrationPage lang="sv" />,
})
