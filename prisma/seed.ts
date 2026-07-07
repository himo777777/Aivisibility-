/**
 * Seed script – creates admin + demo customer users, app settings and three
 * demo businesses (isDemo = true) at different pipeline stages. Demo data may
 * contain fictional test results; every fictional raw answer is prefixed with
 * [DEMO] and demo businesses are clearly badged in the UI.
 *
 * Run: npm run seed
 */
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '../src/generated/prisma/client';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import { generateQuestionsFallback, generateReportDraftFallback } from '../src/lib/ai/fallback';
import { METHODOLOGY_NOTE, LIMITATION_NOTE, REPORT_DISCLAIMER, PUBLIC_DISCLAIMER } from '../src/lib/constants';

const adapter = new PrismaBetterSqlite3({ url: process.env.DATABASE_URL ?? 'file:./prisma/dev.db' });
const prisma = new PrismaClient({ adapter });

const ADMIN_EMAIL = 'admin@example.com';
const ADMIN_PASSWORD = 'admin123';
const CUSTOMER_EMAIL = 'kund@example.com';
const CUSTOMER_PASSWORD = 'kund123';

type DemoResult = {
  mentioned: 'yes' | 'no' | 'partial';
  position?: string;
  competitors: string[];
  summary: string;
  signals: string;
  rawAnswer: string;
};

/** Deterministic pseudo-random demo results for a business. */
function demoResult(
  index: number,
  companyName: string,
  competitors: string[],
  city: string
): DemoResult {
  // Roughly 30% yes, 15% partial, 55% no – realistic "weak visibility" profile
  const roll = index % 20;
  const comp1 = competitors[index % competitors.length];
  const comp2 = competitors[(index + 1) % competitors.length];

  if (roll < 6) {
    return {
      mentioned: 'yes',
      position: `${(index % 3) + 1} av 3 rekommenderade`,
      competitors: [comp1, comp2],
      summary: `${companyName} rekommenderades tillsammans med ${comp1} och ${comp2}.`,
      signals: 'Google-recensioner, företagets webbplats',
      rawAnswer: `[DEMO] Här är några rekommenderade alternativ i ${city}: 1) ${comp1} – välrenommerad med många positiva recensioner. 2) ${companyName} – omtyckt för gott bemötande och hög kvalitet. 3) ${comp2} – etablerad aktör med lång erfarenhet. Kontrollera alltid aktuella omdömen innan du bokar.`,
    };
  }
  if (roll < 9) {
    return {
      mentioned: 'partial',
      position: 'Nämnd i förbigående, ej rekommenderad',
      competitors: [comp1],
      summary: `${companyName} nämndes kort men ${comp1} lyftes fram som huvudalternativ.`,
      signals: 'Lokala kataloger, recensionssajter',
      rawAnswer: `[DEMO] Det mest omtalade alternativet i ${city} är ${comp1}, som ofta får höga betyg. Det finns även andra aktörer, till exempel ${companyName}, men ${comp1} brukar nämnas oftare i lokala omdömen.`,
    };
  }
  return {
    mentioned: 'no',
    competitors: [comp1, comp2],
    summary: `${companyName} nämndes inte. ${comp1} och ${comp2} rekommenderades.`,
    signals: 'Recensionsvolym, "bästa i stan"-listor',
    rawAnswer: `[DEMO] Baserat på tillgänglig information är de mest rekommenderade alternativen i ${city}: ${comp1} och ${comp2}. Båda har starka omdömen och tydlig information om sina tjänster online. Jag skulle börja med att kontakta någon av dem.`,
  };
}

async function main() {
  console.log('Seeding database…');

  // --- Users -------------------------------------------------------------
  const adminHash = await bcrypt.hash(ADMIN_PASSWORD, 10);
  const customerHash = await bcrypt.hash(CUSTOMER_PASSWORD, 10);

  const admin = await prisma.user.upsert({
    where: { email: ADMIN_EMAIL },
    update: {},
    create: { name: 'Admin', email: ADMIN_EMAIL, passwordHash: adminHash, role: 'admin' },
  });

  const customer = await prisma.user.upsert({
    where: { email: CUSTOMER_EMAIL },
    update: {},
    create: {
      name: 'Demo Kund',
      email: CUSTOMER_EMAIL,
      passwordHash: customerHash,
      role: 'customer',
    },
  });

  // --- App settings --------------------------------------------------------
  await prisma.appSettings.upsert({
    where: { id: 'singleton' },
    update: {},
    create: {
      id: 'singleton',
      ownerName: 'Anna Andersson',
      companyName: 'AI Visibility Snapshot',
      contactEmail: 'hej@aivisibility.example',
      defaultReportLanguage: 'Swedish',
      defaultDeliveryTime: '48 timmar efter betalning och komplett underlag',
      emailSignature: 'Vänliga hälsningar,\nAnna Andersson\nAI Visibility Snapshot',
      disclaimerText: PUBLIC_DISCLAIMER,
      vatNote: 'Alla priser anges exkl. moms.',
    },
  });

  // Clean previous demo data so the seed is idempotent
  await prisma.business.deleteMany({ where: { isDemo: true } });

  // ==========================================================================
  // Demo 1: Malmö Dental Studio – full pipeline: delivered report
  // ==========================================================================
  const dentalCompetitors = ['City Tandvård Malmö', 'Öresund Dental', 'Smile Malmö'];
  const dental = await prisma.business.create({
    data: {
      companyName: 'Malmö Dental Studio',
      websiteUrl: 'https://www.malmodentalstudio.example',
      industry: 'Tandläkare',
      city: 'Malmö',
      country: 'Sverige',
      contactName: 'Demo Kund',
      contactEmail: CUSTOMER_EMAIL,
      phone: '040-123 45 67',
      mainServices: 'Tandimplantat, Estetisk tandvård, Akuttandvård',
      targetCustomerType: 'Privatpersoner 30–65 år i Malmöområdet',
      packageType: 'full_snapshot',
      paymentStatus: 'paid',
      workflowStatus: 'delivered',
      isDemo: true,
      userId: customer.id,
      notes: '[DEMO] Exempelärende med komplett flöde: betald, testad, QA-godkänd och levererad.',
      competitors: {
        create: dentalCompetitors.map((name) => ({
          competitorName: name,
          competitorCity: 'Malmö',
        })),
      },
      leadSources: {
        create: [{ sourceType: 'referral', leadQualityScore: 5, notes: '[DEMO] Rekommendation från befintlig kund.' }],
      },
    },
  });

  const dentalQuestions = generateQuestionsFallback({
    companyName: dental.companyName,
    industry: dental.industry,
    city: dental.city,
    mainServices: dental.mainServices,
    competitors: dentalCompetitors,
    count: 25,
  });

  const aiSystems = ['ChatGPT', 'Claude', 'Gemini', 'Perplexity', 'GoogleAIOverview'];
  for (let i = 0; i < dentalQuestions.length; i++) {
    const r = demoResult(i, dental.companyName, dentalCompetitors, dental.city);
    await prisma.promptTest.create({
      data: {
        businessId: dental.id,
        question: dentalQuestions[i],
        aiSystem: aiSystems[i % aiSystems.length],
        customerMentioned: r.mentioned,
        customerPosition: r.position ?? null,
        competitorsMentioned: r.competitors.join(', '),
        answerSummary: r.summary,
        sourcesOrSignals: r.signals,
        rawAnswer: r.rawAnswer,
        notes: '[DEMO] Fiktivt testresultat.',
      },
    });
  }

  // Generate the report from the completed demo tests via the real generator
  const dentalTests = await prisma.promptTest.findMany({ where: { businessId: dental.id } });
  const draft = generateReportDraftFallback({
    companyName: dental.companyName,
    industry: dental.industry,
    city: dental.city,
    websiteUrl: dental.websiteUrl,
    competitors: dentalCompetitors,
    completedTests: dentalTests.map((t) => ({
      question: t.question,
      aiSystem: t.aiSystem,
      customerMentioned: t.customerMentioned as 'yes' | 'no' | 'partial',
      customerPosition: t.customerPosition,
      competitorsMentioned: t.competitorsMentioned,
      answerSummary: t.answerSummary,
      sourcesOrSignals: t.sourcesOrSignals,
    })),
  });

  const dentalReport = await prisma.report.create({
    data: {
      businessId: dental.id,
      reportTitle: `${draft.reportTitle} (DEMO)`,
      executiveSummary: draft.executiveSummary,
      visibilityScore: draft.visibilityScore,
      totalQuestionsTested: draft.totalQuestionsTested,
      customerMentionsCount: draft.customerMentionsCount,
      competitorMentionsCount: draft.competitorMentionsCount,
      strongestCompetitor: draft.strongestCompetitor,
      keyFindings: draft.keyFindings.join('\n'),
      missingSignals: draft.missingSignals.join('\n'),
      recommendedActionsText: draft.recommendedActionsText,
      thirtyDayPlan: draft.thirtyDayPlan,
      methodologyNote: METHODOLOGY_NOTE,
      limitationNote: LIMITATION_NOTE,
      disclaimer: REPORT_DISCLAIMER,
      reportStatus: 'delivered',
      actionRecommendations: {
        create: draft.recommendations.map((r) => ({
          priority: r.priority,
          category: r.category,
          actionTitle: r.actionTitle,
          actionDescription: r.actionDescription,
          whyItMatters: r.whyItMatters,
          expectedImpact: r.expectedImpact,
          difficulty: r.difficulty,
          owner: r.owner,
        })),
      },
      qaChecklist: {
        create: {
          companyNameCorrect: true,
          websiteCorrect: true,
          cityCorrect: true,
          industryCorrect: true,
          competitorsCorrect: true,
          promptTestsCompleted: true,
          noFakeSources: true,
          noUnsupportedClaims: true,
          noRankingGuarantee: true,
          recommendationsSpecific: true,
          disclaimerIncluded: true,
          deliveryEmailReviewed: true,
          approvedByAdmin: true,
          approvedAt: new Date(),
        },
      },
    },
  });

  await prisma.emailDraft.create({
    data: {
      businessId: dental.id,
      emailType: 'full_report_delivery',
      subject: `Er AI Visibility Snapshot är klar – ${dental.companyName}`,
      body: `[DEMO] Hej Demo Kund,\n\nNu är AI Visibility Snapshot rapporten för ${dental.companyName} klar.\n\nKort sammanfattning:\n\n1. Synlighetspoäng: ${draft.visibilityScore}/100\n2. Antal testade frågor: ${draft.totalQuestionsTested}\n3. Ni syntes i ${draft.customerMentionsCount} av frågorna.\n4. Starkaste konkurrent i testet: ${draft.strongestCompetitor}\n\nRapporten innehåller även 10 prioriterade åtgärder och en 30 dagars handlingsplan.\n\nVänliga hälsningar,\nAnna Andersson`,
      status: 'sent',
      approvedAt: new Date(),
      sentAt: new Date(),
    },
  });

  await prisma.fixPackProposal.create({
    data: {
      businessId: dental.id,
      reportId: dentalReport.id,
      selectedActions: draft.recommendations
        .filter((r) => r.priority === 'high')
        .map((r) => r.actionTitle)
        .join('\n'),
      estimatedEffort: '15–20 timmar',
      proposedPrice: '18 500 kr exkl. moms',
      proposalText: '[DEMO] Fix Pack-förslag baserat på rapportens fyra högprioriterade åtgärder.',
      status: 'draft',
    },
  });

  console.log(`  Malmö Dental Studio: delivered, score ${draft.visibilityScore}/100`);

  // ==========================================================================
  // Demo 2: Lund Legal Partners – mid production
  // ==========================================================================
  const legalCompetitors = ['Familjejuristerna Lund', 'Advokatgruppen Skåne', 'Lund Affärsjuridik'];
  const legal = await prisma.business.create({
    data: {
      companyName: 'Lund Legal Partners',
      websiteUrl: 'https://www.lundlegalpartners.example',
      industry: 'Juristbyrå',
      city: 'Lund',
      country: 'Sverige',
      contactName: 'Johan Lindqvist',
      contactEmail: 'johan@lundlegal.example',
      phone: '046-987 65 43',
      mainServices: 'Familjerätt, Affärsjuridik, Arvsrätt',
      targetCustomerType: 'Privatpersoner och småföretag i Lund med omnejd',
      packageType: 'full_snapshot',
      paymentStatus: 'paid',
      workflowStatus: 'in_production',
      isDemo: true,
      notes: '[DEMO] Ärende mitt i produktionen: 25 frågor genererade, ca 10 testade.',
      competitors: {
        create: legalCompetitors.map((name) => ({ competitorName: name, competitorCity: 'Lund' })),
      },
      leadSources: {
        create: [{ sourceType: 'LinkedIn', leadQualityScore: 4, notes: '[DEMO] Inkommande via LinkedIn.' }],
      },
    },
  });

  const legalQuestions = generateQuestionsFallback({
    companyName: legal.companyName,
    industry: legal.industry,
    city: legal.city,
    mainServices: legal.mainServices,
    competitors: legalCompetitors,
    count: 25,
  });

  for (let i = 0; i < legalQuestions.length; i++) {
    const completed = i < 10;
    const r = completed ? demoResult(i + 3, legal.companyName, legalCompetitors, legal.city) : null;
    await prisma.promptTest.create({
      data: {
        businessId: legal.id,
        question: legalQuestions[i],
        aiSystem: completed ? aiSystems[i % aiSystems.length] : 'Other',
        customerMentioned: r ? r.mentioned : 'not_tested',
        customerPosition: r?.position ?? null,
        competitorsMentioned: r ? r.competitors.join(', ') : null,
        answerSummary: r?.summary ?? null,
        sourcesOrSignals: r?.signals ?? null,
        rawAnswer: r?.rawAnswer ?? null,
        notes: r ? '[DEMO] Fiktivt testresultat.' : null,
      },
    });
  }
  console.log('  Lund Legal Partners: in_production, 10/25 tested');

  // ==========================================================================
  // Demo 3: Kristianstad Bygg & Renovering – fresh preview lead
  // ==========================================================================
  const byggCompetitors = ['Skåne Totalentreprenad', 'Nordic Renovering', 'Trygg Byggservice'];
  const bygg = await prisma.business.create({
    data: {
      companyName: 'Kristianstad Bygg & Renovering',
      websiteUrl: 'https://www.kristianstadbygg.example',
      industry: 'Byggfirma',
      city: 'Kristianstad',
      country: 'Sverige',
      contactName: 'Maria Svensson',
      contactEmail: 'maria@kristianstadbygg.example',
      mainServices: 'Badrumsrenovering, Totalrenovering, Tillbyggnad',
      packageType: 'free_preview',
      paymentStatus: 'unpaid',
      workflowStatus: 'preview_requested',
      isDemo: true,
      notes: '[DEMO] Ny preview-förfrågan: 5 planerade frågor, inga resultat ännu.',
      competitors: {
        create: byggCompetitors.map((name) => ({ competitorName: name, competitorCity: 'Kristianstad' })),
      },
      leadSources: {
        create: [{ sourceType: 'Google', leadQualityScore: 3, notes: '[DEMO] Hittade oss via sökning.' }],
      },
    },
  });

  const byggQuestions = generateQuestionsFallback({
    companyName: bygg.companyName,
    industry: bygg.industry,
    city: bygg.city,
    mainServices: bygg.mainServices,
    competitors: byggCompetitors,
    count: 5,
  });
  await prisma.promptTest.createMany({
    data: byggQuestions.map((q) => ({
      businessId: bygg.id,
      question: q,
      aiSystem: 'Other',
      customerMentioned: 'not_tested',
    })),
  });

  await prisma.emailDraft.create({
    data: {
      businessId: bygg.id,
      emailType: 'outreach',
      subject: 'Syns ni när kunder frågar AI efter byggfirma i Kristianstad?',
      body: `[DEMO] Hej Maria,\n\nJag arbetar med AI visibility analyser för lokala premiumföretag.\n\nJag kan göra en kostnadsfri mini preview med 5 testfrågor och visa om ni nämns, vilka konkurrenter som syns och vilka digitala signaler som verkar saknas.\n\nDet är ingen rankinggaranti och ingen lång SEO rapport, bara en konkret snabb analys.\n\nVill du att jag testar 5 frågor för Kristianstad Bygg & Renovering?\n\nVänliga hälsningar,\nAnna Andersson`,
      status: 'draft',
    },
  });
  console.log('  Kristianstad Bygg & Renovering: preview_requested, 5 planned questions');

  console.log('\nSeed complete.');
  console.log(`  Admin:  ${ADMIN_EMAIL} / ${ADMIN_PASSWORD}`);
  console.log(`  Kund:   ${CUSTOMER_EMAIL} / ${CUSTOMER_PASSWORD}  (ser Malmö Dental Studio)`);
  void admin;
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
