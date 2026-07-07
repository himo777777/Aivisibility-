import { describe, expect, it } from 'vitest';
import {
  generateEmailDraftFallback,
  generateQuestionsFallback,
  generateReportDraftFallback,
} from '../ai/fallback';
import { containsBannedClaims } from '../guardrails';
import type { CompletedTest } from '../ai/types';

const CTX = {
  companyName: 'Malmö Dental Studio',
  industry: 'Tandläkare',
  city: 'Malmö',
  mainServices: 'Tandimplantat, Estetisk tandvård, Akuttandvård',
  competitors: ['City Tandvård Malmö', 'Öresund Dental', 'Smile Malmö'],
};

describe('generateQuestionsFallback', () => {
  it.each([5, 10, 15, 25, 50])('generates exactly %i unique questions', (count) => {
    const questions = generateQuestionsFallback({ ...CTX, count });
    expect(questions).toHaveLength(count);
    const unique = new Set(questions.map((q) => q.toLowerCase()));
    expect(unique.size).toBe(count);
  });

  it('avoids duplicating existing questions (append mode)', () => {
    const first = generateQuestionsFallback({ ...CTX, count: 5 });
    const second = generateQuestionsFallback({ ...CTX, count: 5, existingQuestions: first });
    const overlap = second.filter((q) => first.includes(q));
    expect(overlap).toHaveLength(0);
  });

  it('mentions industry and city', () => {
    const questions = generateQuestionsFallback({ ...CTX, count: 25 });
    expect(questions.some((q) => q.includes('Malmö'))).toBe(true);
    expect(questions.some((q) => q.toLowerCase().includes('tandläkare'))).toBe(true);
  });
});

function makeTests(yes: number, no: number, partial: number): CompletedTest[] {
  const tests: CompletedTest[] = [];
  for (let i = 0; i < yes; i++)
    tests.push({
      question: `q-yes-${i}`,
      aiSystem: 'ChatGPT',
      customerMentioned: 'yes',
      competitorsMentioned: 'City Tandvård Malmö',
      sourcesOrSignals: 'Google-recensioner',
    });
  for (let i = 0; i < no; i++)
    tests.push({
      question: `q-no-${i}`,
      aiSystem: 'Gemini',
      customerMentioned: 'no',
      competitorsMentioned: 'City Tandvård Malmö, Öresund Dental',
    });
  for (let i = 0; i < partial; i++)
    tests.push({ question: `q-partial-${i}`, aiSystem: 'Claude', customerMentioned: 'partial' });
  return tests;
}

describe('generateReportDraftFallback', () => {
  const draft = generateReportDraftFallback({
    ...CTX,
    websiteUrl: 'https://example.se',
    completedTests: makeTests(5, 15, 5),
  });

  it('computes the visibility score with the spec formula', () => {
    // (5 + 0.5*5) / 25 * 100 = 30
    expect(draft.visibilityScore).toBe(30);
    expect(draft.totalQuestionsTested).toBe(25);
    expect(draft.customerMentionsCount).toBe(10); // yes + partial
  });

  it('identifies the strongest competitor from mention counts', () => {
    expect(draft.strongestCompetitor).toBe('City Tandvård Malmö');
  });

  it('produces 5–7 key findings and 10 recommendations', () => {
    expect(draft.keyFindings.length).toBeGreaterThanOrEqual(5);
    expect(draft.keyFindings.length).toBeLessThanOrEqual(7);
    expect(draft.recommendations).toHaveLength(10);
  });

  it('never contains guarantee language', () => {
    const allText = [
      draft.executiveSummary,
      ...draft.keyFindings,
      draft.recommendedActionsText,
      draft.thirtyDayPlan,
      ...draft.missingSignals,
      ...draft.recommendations.flatMap((r) => [r.actionDescription, r.whyItMatters, r.expectedImpact]),
    ].join('\n');
    expect(containsBannedClaims(allText)).toBe(false);
  });
});

describe('generateEmailDraftFallback', () => {
  const emailCtx = {
    contactName: 'Anna',
    companyName: 'Malmö Dental Studio',
    industry: 'Tandläkare',
    city: 'Malmö',
    service: 'Tandimplantat',
    senderName: 'Testare',
    visibilityScore: 30,
    totalQuestionsTested: 25,
    customerMentionsCount: 10,
    strongestCompetitor: 'City Tandvård Malmö',
    findings: ['Fynd ett', 'Fynd två', 'Fynd tre'],
    previewMentions: 2,
    previewTotal: 5,
    competitorsSeen: 'City Tandvård Malmö',
    mainGap: 'recensionsvolym',
  };

  it.each(['outreach', 'preview_delivery', 'payment_request', 'full_report_delivery', 'follow_up', 'upsell'])(
    'generates a %s draft without guarantee language',
    (type) => {
      const draft = generateEmailDraftFallback(type, emailCtx);
      expect(draft.subject.length).toBeGreaterThan(5);
      expect(draft.body.length).toBeGreaterThan(50);
      expect(containsBannedClaims(`${draft.subject}\n${draft.body}`)).toBe(false);
    }
  );

  it('interpolates business data into the outreach email', () => {
    const draft = generateEmailDraftFallback('outreach', emailCtx);
    expect(draft.subject).toContain('tandläkare');
    expect(draft.subject).toContain('Malmö');
    expect(draft.body).toContain('Malmö Dental Studio');
    expect(draft.body).toContain('Anna');
  });

  it('throws on unknown email type', () => {
    expect(() => generateEmailDraftFallback('spam', emailCtx)).toThrow();
  });
});
