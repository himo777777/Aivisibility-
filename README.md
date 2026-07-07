# AI Visibility Snapshot

Komplett MVP för att sälja och leverera **AI Visibility Snapshot**-rapporter till små och
medelstora företag.

> **Syns ditt företag när kunder frågar AI?**
> Vi testar om ditt företag dyker upp när potentiella kunder frågar AI efter bästa leverantören
> i din bransch och stad.

Detta är en **marknadsförings- och synlighetsanalys**. Appen ger inga garantier om ranking,
trafik, leads, försäljning eller placering i något AI-system – och innehåller guardrails som
aktivt förhindrar sådana påståenden.

## Innehåll

- **Publik sajt (svenska):** landningssida, prissida, Free Preview-formulär,
  Full Snapshot-beställning, betalsida, tacksida.
- **Admin-backoffice:** KPI-dashboard, filtrerbar lead-/ordertabell, workflow-kanban,
  företagsdetalj med konkurrenter, testfråge-generator, bulk-resultatredigerare,
  preliminära mätvärden, rapportbyggare, QA-checklista, mailutkast, Fix Pack-förslag,
  interna noteringar, manuell lead-skapning, app-inställningar.
- **Kundportal:** status på svenska, testprogress, levererad rapport – inget internt läcker.
- **Rapportvy:** premium, utskriftsvänlig (PDF via webbläsarens "Spara som PDF").
- **AI-assistans med deterministisk fallback:** frågegenerator (6 kategorier),
  rapportutkast, 10 åtgärdsrekommendationer, 30-dagarsplan, 6 svenska mailmallar.
  Inga API-nycklar krävs. Allt genererat innehåll är redigerbart före leverans.

## Teknikstack

Next.js 15 (App Router) · TypeScript · Tailwind CSS v4 · Prisma 7 (SQLite via better-sqlite3,
Rust-fri klient) · Zod v4 · React Hook Form · egen cookie-sessionsauth (jose + bcryptjs) ·
Vitest · Playwright (flödesverifiering).

UI-komponenterna är handskrivna i shadcn/ui-stil (`src/components/ui/`) med
class-variance-authority + tailwind-merge, eftersom shadcn-CLI:t kräver nätverksåtkomst till
sitt registry. De kan ersättas 1:1 med officiella shadcn-komponenter senare.

## Kom igång lokalt

```bash
npm install
cp .env.example .env        # justera SESSION_SECRET
npm run db:apply            # skapar SQLite-schemat (offline-säkert)
npm run seed                # demo-data + användare
npm run dev                 # http://localhost:3000
```

> `npm run db:push` (Prisma) fungerar också i miljöer där binaries.prisma.sh är åtkomligt.
> `npm run db:apply` kör samma DDL från `prisma/init.sql` utan nätverk.

### Inloggningar (från seed)

| Roll  | E-post              | Lösenord  |
|-------|---------------------|-----------|
| Admin | `admin@example.com` | `admin123`|
| Kund  | `kund@example.com`  | `kund123` (ser demo-företaget Malmö Dental Studio) |

**Byt lösenorden i produktion.** Skapa en egen admin genom att ändra uppgifterna i
`prisma/seed.ts` innan seed, eller direkt i databasen (bcrypt-hash, `role = 'admin'`).

### Skapa en admin-användare manuellt

```bash
npx tsx -e "
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from './src/generated/prisma/client';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
const prisma = new PrismaClient({ adapter: new PrismaBetterSqlite3({ url: process.env.DATABASE_URL }) });
async function main() {
  const hash = await bcrypt.hash('DITT-LÖSENORD', 10);
  await prisma.user.create({ data: { name: 'Ditt Namn', email: 'du@example.com', passwordHash: hash, role: 'admin' } });
  console.log('Admin skapad');
}
main();
"
```

## Skript

| Kommando            | Beskrivning                                        |
|---------------------|----------------------------------------------------|
| `npm run dev`       | Dev-server                                         |
| `npm run build`     | Produktionsbygge (inkl. typkontroll + lint)        |
| `npm run typecheck` | `tsc --noEmit`                                     |
| `npm run lint`      | ESLint                                             |
| `npm test`          | Vitest (guardrails, poängformel, generatorer, QA-gate) |
| `npm run db:apply`  | Applicera SQLite-schema från `prisma/init.sql`     |
| `npm run db:generate` | `prisma generate`                                |
| `npm run seed`      | Seed demo-data                                     |
| `npx tsx scripts/verify-flows.ts` | E2E-verifiering av de 12 kritiska flödena (kräver körande dev-server + seed) |

## Miljövariabler

Se `.env.example`. Obligatoriska: `DATABASE_URL`, `SESSION_SECRET`, `APP_URL`.
Valfria platshållare (appen fungerar utan dem):

- `OPENAI_API_KEY`, `ANTHROPIC_API_KEY` – framtida AI-providers; idag används deterministiska
  fallback-generatorer (`src/lib/ai/`).
- `STRIPE_*` – betalning sker via manuell betalningslänk (Admin → Inställningar) och
  admin-knappen "Markera som betald".
- `RESEND_API_KEY` / `SMTP_*` – **inga mail skickas automatiskt**; utkast godkänns och markeras
  som skickade manuellt.

## Guardrails (verkställs server-side)

1. `customerMentioned = yes/no/partial` kräver ifyllt `rawAnswer`; tomt rått svar tvingar
   `not_tested`; `yes/partial` kräver `answerSummary`.
2. Platshållar-svar ("example answer", "demo", "lorem" …) avvisas för riktiga företag –
   endast tillåtna när `isDemo = true`, och demo-data märks tydligt DEMO.
3. Rapporter kan inte godkännas förrän samtliga 13 QA-punkter är ibockade, disclaimer finns
   och texten är fri från garantiformuleringar ("garanterar", "kommer öka leads",
   "kommer synas i ChatGPT" …) – en banned-claims-linter blockerar godkännande.
4. Mailutkast skapas alltid som `draft`, kräver admin-godkännande och markeras som skickade
   manuellt. Ingen automatisk utskicksfunktion finns.
5. `delivered` kräver QA-godkänd rapport; Full Snapshot går inte till produktion utan
   betalning (eller uttryckligt admin-override).
6. Kundportalen använder explicita Prisma-`select` – råa AI-svar, interna noteringar,
   mailutkast och QA-checklistor når aldrig kunden.

## Arbetsflöde (pipeline)

`new_lead → preview_requested → waiting_for_payment → paid → intake_complete →
in_production → qa_review → delivered → follow_up → closed`

Admin flyttar ärenden via kanban-vyn eller snabbåtgärderna på företagssidan.

## Kända begränsningar

- **PDF-export** = utskriftsvänlig rapportvy + webbläsarens "Skriv ut/Spara som PDF"
  (spec-tillåten fallback; serverside-PDF kan läggas till senare).
- **Kanban** använder status-väljare per kort i stället för drag-and-drop.
- **Auth** är en enkel egenbyggd cookie-session (JWT, httpOnly, sameSite=lax). Uppgraderingsväg:
  byt till Auth.js/NextAuth med samma `User`-tabell (lägg till OAuth/magic links), eller
  Supabase Auth vid Postgres-flytt. Lösenordsåterställning saknas i MVP.
- **AI-providers** är inte inkopplade – generatorerna är deterministiska mallar. Interfacet i
  `src/lib/ai/provider.ts` är förberett för OpenAI/Anthropic.
- Intäkts-KPI:n räknar betalda Full Snapshots × 4 900 kr innevarande månad (baserat på `updatedAt`).
- I miljöer utan åtkomst till `binaries.prisma.sh` kan `prisma db push`/`migrate` inte köras –
  använd `npm run db:apply`. `prisma generate` fungerar (Rust-fri klient), men kan behöva
  `PRISMA_SCHEMA_ENGINE_BINARY` satt till en dummy-fil (se kommentar i `scripts/apply-schema.ts`).

## Kräver extern uppsättning (valfritt)

- Stripe Payment Link (klistras in i Admin → Inställningar → Betalningslänk).
- Resend/SMTP om automatiska utskick önskas senare (kräver även kodändring – medvetet).
- OpenAI/Anthropic API-nyckel + provider-implementation för AI-genererade utkast.

## Produktion / Vercel

1. **Databas:** byt till Postgres/Supabase – ändra `provider = "postgresql"` i
   `prisma/schema.prisma`, sätt `DATABASE_URL`, byt driver-adapter till `@prisma/adapter-pg`,
   kör `prisma migrate deploy`. SQLite-filen fungerar inte på Vercels serverless-filsystem.
2. Sätt `SESSION_SECRET` (långt slumpvärde) och `APP_URL` i Vercel-projektets env.
3. `npm run build` är standard-bygget; inga extra steg krävs.
4. Kör seed mot produktionsdatabasen endast om du vill ha demo-data där (märkt DEMO).
5. Lägg in riktiga betalningslänkar och kontaktuppgifter under Admin → Inställningar.

## Rekommenderade nästa steg

1. Riktig AI-provider bakom `AiProvider`-interfacet (utkast förbättras, allt förblir redigerbart).
2. Stripe Checkout + webhook som sätter `paymentStatus = paid` automatiskt.
3. Resend-integration med "skicka"-knapp efter godkännande (behåll manuell gate).
4. Lösenordsåterställning + inbjudningsflöde för kundkonton.
5. Serverside-PDF (t.ex. Playwright/Chromium i CI) för bifogbar rapportfil.
6. Fler e2e-tester i CI (`scripts/verify-flows.ts` kan konverteras till @playwright/test).

## Manuell QA

Se [docs/QA-CHECKLIST.md](docs/QA-CHECKLIST.md).
