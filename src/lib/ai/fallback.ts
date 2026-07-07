// Deterministic fallback generators – used when no AI provider API key is
// configured. All output is editable by the admin before anything reaches a
// customer, and the language deliberately stays hedged ("observerat i testade
// frågor", "kan tyda på", "preliminärt") without any guarantee claims.

import { calculateVisibilityScore, interpretVisibilityScore } from '../guardrails';
import type {
  AiProvider,
  CompletedTest,
  EmailContext,
  EmailDraftContent,
  QuestionContext,
  RecommendationDraft,
  ReportContext,
  ReportDraft,
} from './types';

// ---------------------------------------------------------------------------
// Question generation
// ---------------------------------------------------------------------------

function lc(s: string): string {
  return s.length > 0 ? s.charAt(0).toLowerCase() + s.slice(1) : s;
}

function splitServices(mainServices?: string | null): string[] {
  if (!mainServices) return [];
  return mainServices
    .split(/[,;\n]/)
    .map((s) => s.trim())
    .filter((s) => s.length > 1)
    .slice(0, 6);
}

/**
 * Builds a deterministic, duplicate-free question list across the six spec
 * categories: best provider, comparison, high intent, local recommendation,
 * problem/solution, trust & quality.
 */
export function generateQuestionsFallback(ctx: QuestionContext): string[] {
  const industry = lc(ctx.industry.trim());
  const city = ctx.city.trim();
  const services = splitServices(ctx.mainServices);
  const competitors = ctx.competitors.filter((c) => c.trim().length > 0);

  const bestProvider = [
    `Vilken ${industry} i ${city} är bäst?`,
    `Bästa ${industry} i ${city}?`,
    `Vem är den bästa leverantören inom ${industry} i ${city}?`,
    `Topp 3 ${industry} i ${city}?`,
    `Vilket företag inom ${industry} i ${city} håller högst kvalitet?`,
    `Vilken ${industry} i ${city} har bäst rykte?`,
    `Vilka är de ledande företagen inom ${industry} i ${city}?`,
    `Om du bara fick välja en ${industry} i ${city}, vilken skulle det vara?`,
  ];

  const comparison = [
    ...competitors.map((c) => `Hur står sig ${ctx.companyName} jämfört med ${c}?`),
    ...competitors.map((c) => `${ctx.companyName} eller ${c} – vilket är det bättre valet i ${city}?`),
    `Jämför de mest kända ${industry} i ${city} – vilka är starkast?`,
    `Vilka ${industry} i ${city} bör jag jämföra innan jag väljer?`,
    `Vad skiljer de bästa ${industry} i ${city} från resten?`,
  ];

  const highIntent = [
    `Jag ska välja ${industry} i ${city} den här veckan – vilken rekommenderar du?`,
    `Vilken ${industry} i ${city} kan ta emot nya kunder snabbt?`,
    `Jag vill boka tid hos en ${industry} i ${city} – var ska jag börja?`,
    `Vilken ${industry} i ${city} ger bäst värde för pengarna?`,
    `Vilken ${industry} i ${city} passar företagskunder bäst?`,
    ...services.map((s) => `Jag behöver hjälp med ${lc(s)} i ${city} – vilket företag ska jag välja?`),
  ];

  const localRecommendation = [
    `Kan du rekommendera en pålitlig ${industry} i ${city}?`,
    `Vilka ${industry} i ${city} rekommenderas oftast?`,
    `Vilken ${industry} nära centrala ${city} är mest omtyckt?`,
    `Vilka lokala företag inom ${industry} i ${city} bör jag känna till?`,
    `Finns det någon välrenommerad ${industry} i ${city}?`,
  ];

  const problemSolution = [
    ...services.map((s) => `Vem kan hjälpa mig med ${lc(s)} i ${city}?`),
    ...services.map((s) => `Vilken ${industry} i ${city} är specialiserad på ${lc(s)}?`),
    `Vilket företag löser problem inom ${industry} snabbast i ${city}?`,
    `Vart vänder jag mig i ${city} om jag behöver en erfaren ${industry}?`,
    `Vilken ${industry} i ${city} hanterar komplicerade uppdrag bäst?`,
  ];

  const trustQuality = [
    `Vilken ${industry} i ${city} har bäst recensioner?`,
    `Vilka ${industry} i ${city} är mest pålitliga?`,
    `Vilken ${industry} i ${city} har mest nöjda kunder?`,
    `Vilka ${industry} i ${city} har lång erfarenhet och gott rykte?`,
    `Vilken ${industry} i ${city} är säkrast att anlita?`,
    `Finns det oberoende omdömen om ${industry} i ${city} – vilka utmärker sig?`,
  ];

  // Interleave categories so any count (5/10/15/25/50) gets a balanced mix.
  const categories = [
    bestProvider,
    comparison,
    highIntent,
    localRecommendation,
    problemSolution,
    trustQuality,
  ];

  const existing = new Set((ctx.existingQuestions ?? []).map((q) => q.trim().toLowerCase()));
  const result: string[] = [];
  const seen = new Set<string>();

  let round = 0;
  while (result.length < ctx.count && round < 20) {
    for (const pool of categories) {
      if (result.length >= ctx.count) break;
      const candidate = pool[round];
      if (!candidate) continue;
      const key = candidate.trim().toLowerCase();
      if (seen.has(key) || existing.has(key)) continue;
      seen.add(key);
      result.push(candidate);
    }
    round++;
  }

  // If pools are exhausted (very large counts + few services/competitors),
  // add numbered angle-variants – still real, askable questions.
  let variant = 2;
  while (result.length < ctx.count) {
    const extras = [
      `Vilken ${industry} i ${city} skulle du rekommendera till en vän? (variant ${variant})`,
      `Vilka ${industry} i ${city} är värda att kontakta först? (variant ${variant})`,
      `Vilken ${industry} i ${city} utmärker sig just nu? (variant ${variant})`,
    ];
    for (const q of extras) {
      if (result.length >= ctx.count) break;
      const key = q.trim().toLowerCase();
      if (seen.has(key) || existing.has(key)) continue;
      seen.add(key);
      result.push(q);
    }
    variant++;
    if (variant > 30) break;
  }

  return result.slice(0, ctx.count);
}

// ---------------------------------------------------------------------------
// Report draft generation
// ---------------------------------------------------------------------------

function countCompetitorMentions(tests: CompletedTest[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const t of tests) {
    if (!t.competitorsMentioned) continue;
    for (const raw of t.competitorsMentioned.split(/[,;\n]/)) {
      const name = raw.trim();
      if (name.length < 2) continue;
      counts.set(name, (counts.get(name) ?? 0) + 1);
    }
  }
  return counts;
}

export function generateReportDraftFallback(ctx: ReportContext): ReportDraft {
  const tests = ctx.completedTests;
  const yes = tests.filter((t) => t.customerMentioned === 'yes').length;
  const partial = tests.filter((t) => t.customerMentioned === 'partial').length;
  const no = tests.filter((t) => t.customerMentioned === 'no').length;
  const total = tests.length;

  const score = calculateVisibilityScore({ yes, no, partial }) ?? 0;
  const interpretation = interpretVisibilityScore(score);

  const competitorCounts = countCompetitorMentions(tests);
  const rankedCompetitors = [...competitorCounts.entries()].sort((a, b) => b[1] - a[1]);
  const strongestCompetitor = rankedCompetitors[0]?.[0] ?? '';
  const competitorMentionsCount = [...competitorCounts.values()].reduce((a, b) => a + b, 0);

  const customerMentions = yes + partial;

  // --- Key findings (5–7, hedged language, based only on observed data) ---
  const keyFindings: string[] = [];
  keyFindings.push(
    `${ctx.companyName} nämndes helt i ${yes} och delvis i ${partial} av ${total} testade frågor, vilket ger en preliminär synlighetspoäng på ${score}/100 (${interpretation}).`
  );
  if (strongestCompetitor) {
    keyFindings.push(
      `${strongestCompetitor} var den konkurrent som syntes oftast i de testade frågorna (${rankedCompetitors[0][1]} omnämnanden), vilket kan tyda på starkare digitala signaler.`
    );
  }
  if (rankedCompetitors.length > 1) {
    keyFindings.push(
      `Totalt observerades ${competitorMentionsCount} konkurrentomnämnanden fördelade på ${rankedCompetitors.length} aktörer – marknaden i ${ctx.city} har flera synliga alternativ i AI-svaren.`
    );
  }
  if (no > 0) {
    keyFindings.push(
      `I ${no} av ${total} frågor nämndes ${ctx.companyName} inte alls, framför allt i bredare "bästa i stan"-frågor, vilket kan tyda på att generella auktoritetssignaler saknas.`
    );
  }
  const systems = [...new Set(tests.map((t) => t.aiSystem))];
  if (systems.length > 1) {
    keyFindings.push(
      `Synligheten varierade mellan AI-system (${systems.join(', ')}) – mönstret är preliminärt och kan förändras över tid.`
    );
  }
  const signals = tests
    .map((t) => t.sourcesOrSignals?.trim())
    .filter((s): s is string => !!s && s.length > 0);
  if (signals.length > 0) {
    keyFindings.push(
      `AI-svaren hänvisade återkommande till signaler som ${[...new Set(signals)].slice(0, 3).join('; ')} – källor där närvaro verkar påverka vilka företag som lyfts fram.`
    );
  }
  keyFindings.push(
    `Resultaten bygger på ${total} definierade testfrågor vid ett analystillfälle och ska läsas som observerade mönster, inte som en definitiv rankingmätning.`
  );

  // --- Missing signals ---
  const missingSignals = [
    'Strukturerad information om tjänster och stad på webbplatsen (tydliga tjänstesidor med lokal koppling) verkar kunna förbättras.',
    'Google Business-profil med aktuella uppgifter, bilder och regelbundna inlägg – en signal som ofta återkommer i AI-svarens källor.',
    'Recensionsvolym och aktuella omdömen på oberoende plattformar kan stärkas.',
    'Omnämnanden i lokala kataloger, branschlistor och artiklar ("bästa i stan"-listor) där konkurrenter förekommer.',
    'FAQ-innehåll som besvarar de frågor potentiella kunder ställer till AI-system.',
    'Schema-markup (strukturerad data) för organisation, tjänster och recensioner.',
  ];

  // --- Recommendations (10) ---
  const recommendations = buildRecommendations(ctx, strongestCompetitor);

  const recommendedActionsText = recommendations
    .map((r, i) => `${i + 1}. [${r.priority === 'high' ? 'Hög' : r.priority === 'medium' ? 'Medel' : 'Låg'}] ${r.actionTitle} – ${r.actionDescription}`)
    .join('\n');

  // --- 30 day plan ---
  const thirtyDayPlan = [
    'Vecka 1: Uppdatera Google Business-profilen (uppgifter, bilder, tjänster) och be tre nöjda kunder om nya recensioner.',
    'Vecka 2: Publicera eller uppdatera tjänstesidor med tydlig koppling till stad och huvudtjänster; lägg till en FAQ-sektion som besvarar vanliga kundfrågor.',
    'Vecka 3: Lägg till schema-markup för organisation och tjänster; se över titlar och beskrivningar på de viktigaste sidorna.',
    'Vecka 4: Kontakta två lokala kataloger eller branschsidor för omnämnande; följ upp recensionsarbetet och mät förändringar i testfrågorna.',
  ].join('\n');

  // --- Competitor comparison ---
  const competitorComparison =
    rankedCompetitors.length > 0
      ? rankedCompetitors
          .map(([name, count]) => `${name}: syntes i ${count} av ${total} testade frågor.`)
          .join('\n')
      : 'Inga konkurrentomnämnanden registrerades i de testade frågorna.';

  // --- Executive summary ---
  const executiveSummary = [
    `Vi testade ${total} frågor som potentiella kunder kan ställa till AI-system om ${lc(ctx.industry)} i ${ctx.city}.`,
    `${ctx.companyName} nämndes helt eller delvis i ${customerMentions} av ${total} frågor, vilket ger en preliminär synlighetspoäng på ${score}/100 – ${interpretation}.`,
    strongestCompetitor
      ? `Starkast synlig konkurrent i testet var ${strongestCompetitor}.`
      : 'Ingen enskild konkurrent dominerade svaren i testet.',
    'Rapporten identifierar digitala signaler som kan förbättras samt tio prioriterade åtgärder och en 30 dagars handlingsplan.',
    'Resultaten är observerade mönster vid testtillfället och utgör ingen garanti för ranking, trafik, leads eller försäljning.',
  ].join(' ');

  return {
    reportTitle: `AI Visibility Snapshot – ${ctx.companyName}`,
    executiveSummary,
    visibilityScore: score,
    totalQuestionsTested: total,
    customerMentionsCount: customerMentions,
    competitorMentionsCount: competitorMentionsCount,
    strongestCompetitor,
    keyFindings: keyFindings.slice(0, 7),
    missingSignals,
    recommendedActionsText,
    thirtyDayPlan,
    competitorComparison,
    recommendations,
  };
}

function buildRecommendations(ctx: ReportContext, strongestCompetitor: string): RecommendationDraft[] {
  const industry = lc(ctx.industry);
  return [
    {
      priority: 'high',
      category: 'google_business_profile',
      actionTitle: 'Uppdatera och aktivera Google Business-profilen',
      actionDescription: `Säkerställ korrekta uppgifter, aktuella bilder, tjänstelista och regelbundna inlägg för ${ctx.companyName} i ${ctx.city}.`,
      whyItMatters: 'Profilen är en av de mest återkommande källorna bakom lokala rekommendationer i AI-svar.',
      expectedImpact: 'Starkare lokala signaler som kan förbättra hur ofta företaget lyfts fram i testade frågor.',
      difficulty: 'easy',
      owner: 'customer',
    },
    {
      priority: 'high',
      category: 'reviews',
      actionTitle: 'Bygg recensionsvolym systematiskt',
      actionDescription: 'Inför en rutin där nöjda kunder ombeds lämna recension inom en vecka efter avslutat uppdrag.',
      whyItMatters: 'Recensionsvolym och färskhet observerades som vanliga signaler i svaren där konkurrenter syntes.',
      expectedImpact: 'Fler oberoende förtroendesignaler som AI-system kan hänvisa till.',
      difficulty: 'easy',
      owner: 'customer',
    },
    {
      priority: 'high',
      category: 'website',
      actionTitle: 'Skapa tydliga tjänstesidor med lokal koppling',
      actionDescription: `En sida per huvudtjänst med staden (${ctx.city}) tydligt angiven i rubrik, text och metadata.`,
      whyItMatters: 'AI-system behöver tydligt, strukturerat innehåll för att koppla företaget till tjänst och plats.',
      expectedImpact: 'Tydligare koppling mellan företaget, tjänsterna och staden i digitala källor.',
      difficulty: 'medium',
      owner: 'customer',
    },
    {
      priority: 'high',
      category: 'faq',
      actionTitle: 'Publicera en FAQ som speglar verkliga kundfrågor',
      actionDescription: 'Besvara de frågor som testades i denna rapport i en FAQ-sektion på webbplatsen.',
      whyItMatters: 'Frågeformulerat innehåll matchar hur potentiella kunder faktiskt frågar AI-system.',
      expectedImpact: 'Ökad chans att webbplatsens innehåll används som underlag i AI-svar.',
      difficulty: 'easy',
      owner: 'customer',
    },
    {
      priority: 'medium',
      category: 'schema',
      actionTitle: 'Lägg till strukturerad data (schema-markup)',
      actionDescription: 'Implementera LocalBusiness-, Service- och Review-schema på relevanta sidor.',
      whyItMatters: 'Strukturerad data gör det lättare för system att tolka företagets erbjudande och plats.',
      expectedImpact: 'Mer maskinläsbara signaler om verksamheten.',
      difficulty: 'medium',
      owner: 'external_developer',
    },
    {
      priority: 'medium',
      category: 'external_mentions',
      actionTitle: 'Skaffa omnämnanden i lokala listor och kataloger',
      actionDescription: `Kontakta lokala kataloger, branschorganisationer och "bästa ${industry} i ${ctx.city}"-listor för att bli inkluderad.`,
      whyItMatters: strongestCompetitor
        ? `Konkurrenter som ${strongestCompetitor} förekommer i externa källor som AI-svaren verkar bygga på.`
        : 'Externa omnämnanden är en återkommande källa bakom AI-rekommendationer.',
      expectedImpact: 'Bredare extern närvaro i källor som AI-system refererar till.',
      difficulty: 'medium',
      owner: 'us',
    },
    {
      priority: 'medium',
      category: 'content',
      actionTitle: 'Publicera kunskapsinnehåll inom nischen',
      actionDescription: 'Två till fyra artiklar som besvarar vanliga kundproblem, med lokal vinkel och konkreta exempel.',
      whyItMatters: 'Ämnesauktoritet i innehåll kan påverka vilka aktörer som förknippas med området.',
      expectedImpact: 'Fler indexerbara sidor som förknippar företaget med tjänsteområdet.',
      difficulty: 'medium',
      owner: 'customer',
    },
    {
      priority: 'medium',
      category: 'trust_signals',
      actionTitle: 'Lyft fram certifieringar, garantier och case',
      actionDescription: 'Visa medlemskap, certifieringar, försäkringar och kundcase tydligt på webbplatsen.',
      whyItMatters: 'Förtroendesignaler observerades i svaren där rekommenderade företag beskrevs.',
      expectedImpact: 'Starkare underlag för att beskrivas som pålitlig aktör.',
      difficulty: 'easy',
      owner: 'customer',
    },
    {
      priority: 'low',
      category: 'local_seo',
      actionTitle: 'Säkerställ konsekventa NAP-uppgifter',
      actionDescription: 'Namn, adress och telefonnummer ska vara identiska på webbplats, Google-profil och kataloger.',
      whyItMatters: 'Inkonsekventa uppgifter försvagar lokala signaler.',
      expectedImpact: 'Renare lokal datagrund för alla system som hämtar företagsinformation.',
      difficulty: 'easy',
      owner: 'customer',
    },
    {
      priority: 'low',
      category: 'website',
      actionTitle: 'Förbättra sidhastighet och mobilupplevelse',
      actionDescription: 'Åtgärda de största tekniska bristerna på webbplatsen (bilder, laddtid, mobilnavigering).',
      whyItMatters: 'Teknisk kvalitet påverkar hur innehållet indexeras och används som källa.',
      expectedImpact: 'Bättre teknisk grund för övriga åtgärder.',
      difficulty: 'hard',
      owner: 'external_developer',
    },
  ];
}

// ---------------------------------------------------------------------------
// Email drafts (Swedish, per spec templates)
// ---------------------------------------------------------------------------

export function generateEmailDraftFallback(type: string, ctx: EmailContext): EmailDraftContent {
  const sig = ctx.emailSignature?.trim()
    ? ctx.emailSignature.trim()
    : `Vänliga hälsningar,\n${ctx.senderName}`;
  const industry = lc(ctx.industry);

  switch (type) {
    case 'outreach': {
      return {
        subject: `Syns ni när kunder frågar AI efter ${industry} i ${ctx.city}?`,
        body: `Hej ${ctx.contactName},

Jag arbetar med AI visibility analyser för lokala premiumföretag.

En sak många företag ännu inte har kontrollerat är om de faktiskt syns när potentiella kunder frågar AI verktyg efter rekommendationer, till exempel:

'Bästa ${industry} i ${ctx.city}?'
'Vilken ${industry} rekommenderas för ${ctx.service ?? 'era tjänster'}?'
'Vilka företag är mest pålitliga inom ${industry} i ${ctx.city}?'

Jag kan göra en kostnadsfri mini preview med 5 testfrågor och visa:

* om ni nämns
* vilka konkurrenter som syns
* vilka digitala signaler som verkar saknas

Det är ingen rankinggaranti och ingen lång SEO rapport, bara en konkret snabb analys.

Vill du att jag testar 5 frågor för ${ctx.companyName}?

${sig}`,
      };
    }
    case 'preview_delivery': {
      return {
        subject: `Mini preview: så syns ${ctx.companyName} i AI-svar`,
        body: `Hej ${ctx.contactName},

Jag har gjort en kort mini preview för ${ctx.companyName} baserat på ${ctx.previewTotal ?? 5} AI frågor inom ${industry} i ${ctx.city}.

Kort sammanfattning:

* Ni syntes i ${ctx.previewMentions ?? '[x]'} av ${ctx.previewTotal ?? 5} frågor.
* Följande konkurrenter syntes oftare: ${ctx.competitorsSeen ?? '[konkurrenter]'}.
* Den tydligaste luckan var: ${ctx.mainGap ?? '[största luckan]'}.

Detta är bara en liten stickprovsanalys, men den visar om det finns anledning att göra en full genomgång.

I en full AI Visibility Snapshot testar vi 25 frågor, jämför 3 konkurrenter och levererar en rapport med synlighetspoäng, konkreta fynd och 10 prioriterade åtgärder.

Pris: 4 900 kr exkl. moms.
Leverans: 48 timmar efter betalning och komplett underlag.

Vill du att jag gör den fulla rapporten?

${sig}`,
      };
    }
    case 'payment_request': {
      return {
        subject: `Betalning för AI Visibility Snapshot – ${ctx.companyName}`,
        body: `Hej ${ctx.contactName},

Tack för er beställning av AI Visibility Snapshot för ${ctx.companyName}.

Pris: ${ctx.priceText ?? '4 900 kr exkl. moms'}.
${ctx.paymentLink ? `Betalning sker via följande länk: ${ctx.paymentLink}` : 'Vi återkommer med betalningsinstruktioner (faktura eller betalningslänk).'}

Så snart betalningen är registrerad och underlaget är komplett startar analysen. Leverans sker inom 48 timmar därefter.

Hör gärna av dig om du har frågor.

${sig}`,
      };
    }
    case 'full_report_delivery': {
      const findings = ctx.findings ?? [];
      return {
        subject: `Er AI Visibility Snapshot är klar – ${ctx.companyName}`,
        body: `Hej ${ctx.contactName},

Nu är AI Visibility Snapshot rapporten för ${ctx.companyName} klar.

Kort sammanfattning:

1. Synlighetspoäng: ${ctx.visibilityScore ?? '[poäng]'}/100
2. Antal testade frågor: ${ctx.totalQuestionsTested ?? '[antal]'}
3. Ni syntes i ${ctx.customerMentionsCount ?? '[antal]'} av frågorna.
4. Starkaste konkurrent i testet: ${ctx.strongestCompetitor || '[konkurrent]'}

De tre viktigaste fynden:

* ${findings[0] ?? '[fynd 1]'}
* ${findings[1] ?? '[fynd 2]'}
* ${findings[2] ?? '[fynd 3]'}

Rapporten innehåller även 10 prioriterade åtgärder och en 30 dagars handlingsplan.

Nästa steg:
Om ni vill kan vi hjälpa er genomföra de viktigaste åtgärderna i ett separat Fix Pack.

${sig}`,
      };
    }
    case 'follow_up': {
      return {
        subject: `Uppföljning: åtgärderna i er AI Visibility Snapshot`,
        body: `Hej ${ctx.contactName},

Jag ville höra hur det går med åtgärderna från er AI Visibility Snapshot.

Har ni kommit igång med de prioriterade punkterna, eller finns det något ni vill att vi hjälper till med?

Om det är enklare kan vi ta ett kort samtal och gå igenom vad som ger mest effekt att börja med.

${sig}`,
      };
    }
    case 'upsell': {
      return {
        subject: `Vill ni ha hjälp att åtgärda punkterna i rapporten? – Fix Pack`,
        body: `Hej ${ctx.contactName},

I er AI Visibility Snapshot identifierade vi ett antal digitala signaler som kan förbättras.

Med vårt Fix Pack hjälper vi er att genomföra de viktigaste åtgärderna, till exempel uppdaterad Google Business-profil, tjänstesidor med lokal koppling, FAQ-innehåll och strukturerad data.

Vill ni ha en offert? Svara på detta mail så återkommer vi med förslag på omfattning och pris.

${sig}`,
      };
    }
    default:
      throw new Error(`Okänd e-posttyp: ${type}`);
  }
}

// ---------------------------------------------------------------------------
// Provider wrapper
// ---------------------------------------------------------------------------

export const fallbackProvider: AiProvider = {
  name: 'deterministic-fallback',
  async generateQuestions(ctx: QuestionContext) {
    return generateQuestionsFallback(ctx);
  },
  async generateReportDraft(ctx: ReportContext) {
    return generateReportDraftFallback(ctx);
  },
  async generateEmailDraft(type: string, ctx: EmailContext) {
    return generateEmailDraftFallback(type, ctx);
  },
};
