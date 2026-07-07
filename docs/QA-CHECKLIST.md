# Manuell QA-checklista – AI Visibility Snapshot

Kör efter `npm run db:apply && npm run seed && npm run dev`. Automatisk motsvarighet finns i
`scripts/verify-flows.ts` (54 kontroller, alla gröna vid senaste körning).

## Publika sidor

- [ ] `/` visar hero med "Syns ditt företag när kunder frågar AI?", problem-, exempel-,
      innehålls-, steg-, pris-, FAQ- och disclaimer-sektioner på svenska.
- [ ] `/pricing` visar Free Preview (0 kr), Full Snapshot (4 900 kr, "Mest valt"), Fix Pack (offert).
- [ ] Ingen sida innehåller garantiformuleringar om ranking/trafik/leads/försäljning.
- [ ] Mobil (375 px): ingen horisontell scroll på `/`, `/pricing`, formulär, `/login`.

## Flöde 1 – Free Preview

- [ ] `/free-preview` kräver samtycke; ogiltig e-post/URL stoppas.
- [ ] Efter submit: redirect till tacksida; Business skapad med `free_preview` /
      `unpaid` / `preview_requested`; konkurrent + leadkälla skapade; inga PromptTests.

## Flöde 2 – Full Snapshot

- [ ] `/full-snapshot` kräver samtycke + disclaimer-bekräftelse och minst en konkurrent.
- [ ] Efter submit: redirect till `/payment/[id]` med "Din beställning är mottagen",
      pris 4 900 kr exkl. moms och manuellt betalningsbesked (ingen Stripe-nyckel behövs).
- [ ] Business: `full_snapshot` / `pending` / `waiting_for_payment`; 3 konkurrenter.

## Flöden 3–4 – Frågegenerator

- [ ] "Generera 5 preview-frågor" skapar exakt 5; "Generera 25" exakt 25 (append utan dubbletter).
- [ ] Varning visas: "Detta skapar endast planerade testfrågor…".
- [ ] Alla nya frågor: `not_tested`, tomt rått svar, tom sammanfattning, aiSystem = Other.
- [ ] Vid befintliga frågor frågar appen append/replace (append är default). Replace raderar
      aldrig frågor med inmatade resultat.

## Flöden 5–6 – Resultatinmatning

- [ ] Sätta Ja/Nej/Delvis utan rått svar → blockeras med tydligt felmeddelande.
- [ ] Platshållarsvar ("example answer", "demo") → blockeras för icke-demo-företag.
- [ ] Ja/Delvis utan sammanfattning → blockeras.
- [ ] Riktigt rått svar + klassificering → sparas; räknare och preliminär synlighet uppdateras.
- [ ] Bulk-editorn kan filtrera (resultat/AI-system/sök), räkna, kopiera och exportera CSV.

## Flöde 7 – Rapportgenerering

- [ ] Utan slutförda tester → generering blockeras med felmeddelande.
- [ ] Med t.ex. 10/25 testade → rapport baseras på exakt 10 (`totalQuestionsTested = 10`).
- [ ] Poängformel: (ja + 0,5 × delvis) / slutförda × 100; tolkningsband korrekt.
- [ ] Rapporten innehåller metodnotering, begränsningar och disclaimer; allt redigerbart.

## Flöden 8–9 – QA-gate

- [ ] "Godkänn rapport" utan komplett checklista → blockeras och saknade punkter listas.
- [ ] Text med "garanterar…" → godkännande blockeras även med komplett checklista.
- [ ] Alla 13 punkter ibockade → godkännande fungerar; `delivered` kräver godkänd rapport.

## Flöde 10 – Kundportal

- [ ] Kund ser: företag, paket, betal-/workflow-status (svenska meddelanden), konkurrenter,
      antal frågor, progress-%, leveransnot, rapportlänk (endast när levererad), disclaimer,
      supportmail.
- [ ] Kund ser INTE: råa svar, intern testtabell, mailutkast, QA-checklista, interna noteringar.
- [ ] Kund blockeras från `/admin` och från andras/icke-levererade rapporter (404).

## Flöde 11 – Mailutkast

- [ ] Alla 6 typer genereras på svenska med korrekt interpolering.
- [ ] Status alltid `draft` → kräver godkännande → "Markera som skickat" är manuellt.
- [ ] Redigering av godkänt utkast återställer till `draft`.

## Flöde 12 – Rapportvy & utskrift

- [ ] `/report/[id]` visar 11 sektioner i premiumlayout; DEMO-badge för demo-data.
- [ ] "Skriv ut / Spara som PDF" ger ren utskrift (toolbar/CTA döljs).
- [ ] Fix Pack-CTA visas på levererad rapport och skapar internt offertunderlag.

## Admin övrigt

- [ ] KPI-kort, filter (status/paket/betalning/bransch/stad/idag) och kanban fungerar.
- [ ] Full Snapshot → "Starta produktion" utan betalning kräver override-bekräftelse.
- [ ] Manuell lead-skapning med kvalitetsguide 1–5 fungerar.
- [ ] Inställningar sparas (betalningslänk syns direkt på betalsidan).
