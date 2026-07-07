import { describe, expect, it } from 'vitest';
import {
  calculateVisibilityScore,
  containsBannedClaims,
  findBannedClaims,
  interpretVisibilityScore,
  looksLikeFakeAnswer,
  missingQaItems,
  QA_CHECKLIST_ITEMS,
  qaChecklistComplete,
  validatePromptTestResult,
  type QAChecklistState,
} from '../guardrails';

const REAL_ANSWER =
  'Här är några rekommenderade tandläkare i Malmö: City Tandvård har goda omdömen och lång erfarenhet av implantat.';

describe('validatePromptTestResult', () => {
  it('blocks yes/no/partial without rawAnswer (Flow 5)', () => {
    for (const mentioned of ['yes', 'no', 'partial']) {
      const result = validatePromptTestResult(
        { customerMentioned: mentioned, rawAnswer: '', answerSummary: 'x' },
        { isDemo: false }
      );
      expect(result.ok).toBe(false);
    }
  });

  it('allows results when rawAnswer exists (Flow 6)', () => {
    const result = validatePromptTestResult(
      { customerMentioned: 'no', rawAnswer: REAL_ANSWER, answerSummary: '' },
      { isDemo: false }
    );
    expect(result.ok).toBe(true);
  });

  it('allows not_tested with empty rawAnswer', () => {
    const result = validatePromptTestResult(
      { customerMentioned: 'not_tested', rawAnswer: '' },
      { isDemo: false }
    );
    expect(result.ok).toBe(true);
  });

  it('requires answerSummary for yes and partial', () => {
    const yes = validatePromptTestResult(
      { customerMentioned: 'yes', rawAnswer: REAL_ANSWER, answerSummary: '' },
      { isDemo: false }
    );
    expect(yes.ok).toBe(false);

    const partial = validatePromptTestResult(
      { customerMentioned: 'partial', rawAnswer: REAL_ANSWER, answerSummary: '  ' },
      { isDemo: false }
    );
    expect(partial.ok).toBe(false);

    const withSummary = validatePromptTestResult(
      { customerMentioned: 'yes', rawAnswer: REAL_ANSWER, answerSummary: 'Kunden nämns som nr 2.' },
      { isDemo: false }
    );
    expect(withSummary.ok).toBe(true);
  });

  it('rejects placeholder raw answers unless demo', () => {
    const fake = validatePromptTestResult(
      { customerMentioned: 'yes', rawAnswer: 'example answer', answerSummary: 'x' },
      { isDemo: false }
    );
    expect(fake.ok).toBe(false);

    const demo = validatePromptTestResult(
      { customerMentioned: 'yes', rawAnswer: 'example answer', answerSummary: 'x' },
      { isDemo: true }
    );
    expect(demo.ok).toBe(true);
  });
});

describe('looksLikeFakeAnswer', () => {
  it.each(['demo', 'example answer', 'test svar', 'lorem ipsum dolor sit amet', 'N/A', 'xxx', '...'])(
    'flags "%s"',
    (input) => {
      expect(looksLikeFakeAnswer(input)).toBe(true);
    }
  );

  it('accepts realistic answers', () => {
    expect(looksLikeFakeAnswer(REAL_ANSWER)).toBe(false);
  });

  it('flags too-short answers', () => {
    expect(looksLikeFakeAnswer('Bra svar')).toBe(true);
  });
});

describe('calculateVisibilityScore', () => {
  it('returns null when nothing is completed', () => {
    expect(calculateVisibilityScore({ yes: 0, no: 0, partial: 0 })).toBeNull();
  });

  it('applies the spec formula: (yes + 0.5*partial) / completed * 100', () => {
    expect(calculateVisibilityScore({ yes: 5, no: 15, partial: 5 })).toBe(30);
    expect(calculateVisibilityScore({ yes: 25, no: 0, partial: 0 })).toBe(100);
    expect(calculateVisibilityScore({ yes: 0, no: 25, partial: 0 })).toBe(0);
    expect(calculateVisibilityScore({ yes: 0, no: 0, partial: 10 })).toBe(50);
  });
});

describe('interpretVisibilityScore', () => {
  it('maps score bands to Swedish interpretations', () => {
    expect(interpretVisibilityScore(0)).toBe('mycket låg synlighet');
    expect(interpretVisibilityScore(20)).toBe('mycket låg synlighet');
    expect(interpretVisibilityScore(21)).toBe('låg synlighet');
    expect(interpretVisibilityScore(40)).toBe('låg synlighet');
    expect(interpretVisibilityScore(41)).toBe('måttlig synlighet');
    expect(interpretVisibilityScore(60)).toBe('måttlig synlighet');
    expect(interpretVisibilityScore(61)).toBe('stark synlighet');
    expect(interpretVisibilityScore(80)).toBe('stark synlighet');
    expect(interpretVisibilityScore(81)).toBe('mycket stark synlighet');
    expect(interpretVisibilityScore(100)).toBe('mycket stark synlighet');
  });
});

describe('banned claims linter', () => {
  it('finds Swedish guarantee phrases', () => {
    expect(containsBannedClaims('Vi garanterar topplacering.')).toBe(true);
    expect(containsBannedClaims('Detta kommer öka leads direkt.')).toBe(true);
    expect(containsBannedClaims('Ni kommer synas i ChatGPT inom en vecka.')).toBe(true);
    expect(findBannedClaims('Vi säkerställer ranking och garanterar resultat.')).toContain('garanterar');
  });

  it('accepts hedged, observation-based language', () => {
    const ok =
      'Observerat i testade frågor: konkurrenten syntes oftare. Detta kan tyda på digitala signaler som kan förbättras. Resultatet är preliminärt.';
    expect(containsBannedClaims(ok)).toBe(false);
  });

  it('handles null/empty', () => {
    expect(containsBannedClaims(null)).toBe(false);
    expect(containsBannedClaims('')).toBe(false);
  });
});

describe('QA checklist gate', () => {
  const complete = Object.fromEntries(QA_CHECKLIST_ITEMS.map((i) => [i, true])) as QAChecklistState;

  it('blocks approval until all 13 items are true (Flow 8)', () => {
    expect(qaChecklistComplete(null)).toBe(false);
    expect(qaChecklistComplete({})).toBe(false);
    const almost = { ...complete, approvedByAdmin: false };
    expect(qaChecklistComplete(almost)).toBe(false);
  });

  it('passes when everything is checked (Flow 9)', () => {
    expect(qaChecklistComplete(complete)).toBe(true);
    expect(missingQaItems(complete)).toHaveLength(0);
  });

  it('reports missing items', () => {
    const missing = missingQaItems({ ...complete, noRankingGuarantee: false });
    expect(missing).toEqual(['noRankingGuarantee']);
  });
});
