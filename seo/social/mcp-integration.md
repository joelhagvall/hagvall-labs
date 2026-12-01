# Social Drafts: /mcp-integration (Owner Posts Manually)

Do not post automatically. Drafts for Joel to review and post after deploy.

## X (Swedish)

En AI-modell ska aldrig få fri åtkomst mot ett verksamhetssystem. Säkerhetsreglerna måste ligga i koden runt MCP-verktyget, inte bara i en prompt:

- skilda läs- och skrivverktyg
- deterministisk personuppgiftsspärr (eller Maskera lokalt)
- kvotkontroll + läs-tillbaka efter varje ändring
- offline-demo på syntetiska testdata

Skrev ihop hur jag bygger MCP-kopplingar mot både moderna API:er och äldre portaler (inkl. Eneo):
https://hagvall-labs.com/mcp-integration

## LinkedIn (Swedish)

Många testar AI-plattformar som Eneo, Claude eller ChatGPT i dag, men fastnar så fort assistenten behöver data ur ett äldre verksamhetssystem, en stängd portal eller ett reglerat API.

Det är där Model Context Protocol (MCP) gör nytta, förutsatt att man bygger kontrollerna i koden och inte förlitar sig på promptar:
1. Separera läs- och skrivverktyg (börja ofta read-only).
2. Lägg deterministiska spärrar eller lokal maskering med Maskera före externa AI-anrop.
3. Kontrollera villkor före skrivning och läs tillbaka tillståndet efteråt.
4. Utveckla mot syntetiska testdata med maskinläsbara felkoder.

Hela genomgången och exempel på fyra egna MCP-byggen:
https://hagvall-labs.com/mcp-integration
