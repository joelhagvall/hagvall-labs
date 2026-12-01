# Social Drafts: /system-utan-api (Owner Posts Manually)

Do not post automatically. Drafts for Joel to review and post after deploy.

## X (Swedish)

"Det saknar API, så vi måste köpa RPA eller byta ut hela systemet."

Ofta inte. En klickrobot går sönder så fort en knapp flyttas. En egen adapter mot exporter eller webbtrafiken (t.ex. ASP.NET Web Forms) blir vanlig kod ni äger, med läs-tillbaka-kontroll och noll robotlicenser.

Skrev ner de tre sätten, när RPA faktiskt passar bättre och när man ska låta bli:
https://hagvall-labs.com/system-utan-api

## LinkedIn (Swedish)

Många tror att ett äldre affärssystem eller en sluten webbportal utan API lämnar två val: fortsätta klicka för hand, eller köpa dyra RPA-licenser.

I praktiken finns det tre sätt att koppla ett slutet system inom er egen avtalade åtkomst:
1. Exporter och filer med deterministisk validering (AI bara där fri text eller mejl måste tolkas).
2. En egen adapter mot webbtrafiken som kapslar in flödet i ett API eller MCP-verktyg.
3. Kontrollerad gränssnittsautomation med kvotkontroll och läs-tillbaka-verifiering.

Minst lika viktigt är när man INTE ska bygga en egen koppling: när leverantören redan har ett fungerande API, när avtalet säger nej, eller när uppgiften bara sker en gång i månaden.

Hela genomgången (inklusive en rak jämförelse mellan egen adapter och RPA):
https://hagvall-labs.com/system-utan-api
