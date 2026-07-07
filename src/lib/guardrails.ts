// Global guardrails for AI Visibility Snapshot.
//
// These functions are called from server actions (never only from the UI) so
// the rules hold regardless of how a request reaches the server:
//  - no fake test results (placeholder raw answers rejected unless demo)
//  - no customerMentioned = yes/no/partial without rawAnswer
//  - no report approval without a fully completed QA checklist
//  - no guarantee-language in reports or emails

import { interpretVisibilityScore } from './constants';

// ---------------------------------------------------------------------------
// Banned claim language (guarantees of ranking/traffic/leads/sales/placement)
// ---------------------------------------------------------------------------

const BANNED_PHRASES = [
  'garanterar',
  'garanterad ranking',
  'garanterad placering',
  'säkerställer ranking',
  'säkerställer placering',
  'kommer öka leads',
  'kommer att öka leads',
  'kommer öka trafiken',
  'kommer att öka trafiken',
  'kommer öka försäljningen',
  'kommer att öka försäljningen',
  'kommer synas i chatgpt',
  'kommer att synas i chatgpt',
  'guaranteed ranking',
  'guaranteed traffic',
  'guaranteed leads',
  'guaranteed sales',
  'we guarantee',
];

export function findBannedClaims(text: string | null | undefined): string[] {
  if (!text) return [];
  const lower = text.toLowerCase();
  return BANNED_PHRASES.filter((phrase) => lower.includes(phrase));
}

export function containsBannedClaims(text: string | null | undefined): boolean {
  return findBannedClaims(text).length > 0;
}

// ---------------------------------------------------------------------------
// Fake/placeholder raw answers (only allowed for demo businesses)
// ---------------------------------------------------------------------------

const FAKE_ANSWER_PATTERNS: RegExp[] = [
  /^\s*(example answer|exempelsvar|example|sample answer|sample)\s*\.?\s*$/i,
  /^\s*(demo|demo answer|demo svar|test|test svar|testsvar|test answer)\s*\.?\s*$/i,
  /^\s*(placeholder|todo|tbd|n\/a|na|xxx+|\.{2,}|-+)\s*$/i,
  /^\s*lorem ipsum/i,
  /^\s*(asdf|qwerty|abc|123)+\s*$/i,
];

const MIN_RAW_ANSWER_LENGTH = 20;

export function looksLikeFakeAnswer(rawAnswer: string): boolean {
  const trimmed = rawAnswer.trim();
  if (trimmed.length === 0) return false; // empty is handled separately
  if (trimmed.length < MIN_RAW_ANSWER_LENGTH) return true;
  return FAKE_ANSWER_PATTERNS.some((re) => re.test(trimmed));
}

// ---------------------------------------------------------------------------
// PromptTest result validation
// ---------------------------------------------------------------------------

export type PromptTestResultInput = {
  customerMentioned: string;
  rawAnswer?: string | null;
  answerSummary?: string | null;
};

export type GuardrailResult = { ok: true } | { ok: false; error: string };

/**
 * Enforces the core PromptTest rules:
 *  - yes/no/partial requires a non-empty rawAnswer
 *  - empty rawAnswer forces not_tested
 *  - yes/partial requires answerSummary
 *  - placeholder/fake raw answers are rejected unless the business is a demo
 */
export function validatePromptTestResult(
  input: PromptTestResultInput,
  opts: { isDemo: boolean }
): GuardrailResult {
  const raw = (input.rawAnswer ?? '').trim();
  const mentioned = input.customerMentioned;

  if (mentioned !== 'not_tested' && raw.length === 0) {
    return {
      ok: false,
      error:
        'Resultat kan inte anges utan rått AI-svar. Fyll i rawAnswer från den faktiska testningen, eller sätt status till "Ej testad".',
    };
  }

  if (mentioned === 'not_tested' && raw.length > 0) {
    // Allowed: raw answer pasted but not yet classified. No error.
  }

  if (raw.length > 0 && !opts.isDemo && looksLikeFakeAnswer(raw)) {
    return {
      ok: false,
      error:
        'Det råa svaret ser ut som en platshållare (t.ex. "example answer"/"demo"). Klistra in det verkliga AI-svaret. Platshållare tillåts endast för demo-företag.',
    };
  }

  if (
    (mentioned === 'yes' || mentioned === 'partial') &&
    (input.answerSummary ?? '').trim().length === 0
  ) {
    return {
      ok: false,
      error: 'Sammanfattning av svaret (answerSummary) krävs när kunden nämns helt eller delvis.',
    };
  }

  return { ok: true };
}

// ---------------------------------------------------------------------------
// Visibility score
// ---------------------------------------------------------------------------

export type MentionCounts = {
  yes: number;
  no: number;
  partial: number;
};

/**
 * visibilityScore = (yes + 0.5 * partial) / completedTests * 100
 * Returns null when no tests are completed ("Inga testresultat är inmatade ännu.").
 */
export function calculateVisibilityScore(counts: MentionCounts): number | null {
  const completed = counts.yes + counts.no + counts.partial;
  if (completed === 0) return null;
  const score = ((counts.yes + 0.5 * counts.partial) / completed) * 100;
  return Math.round(Math.min(100, Math.max(0, score)));
}

export { interpretVisibilityScore };

// ---------------------------------------------------------------------------
// QA checklist gate
// ---------------------------------------------------------------------------

export const QA_CHECKLIST_ITEMS = [
  'companyNameCorrect',
  'websiteCorrect',
  'cityCorrect',
  'industryCorrect',
  'competitorsCorrect',
  'promptTestsCompleted',
  'noFakeSources',
  'noUnsupportedClaims',
  'noRankingGuarantee',
  'recommendationsSpecific',
  'disclaimerIncluded',
  'deliveryEmailReviewed',
  'approvedByAdmin',
] as const;

export type QAChecklistItem = (typeof QA_CHECKLIST_ITEMS)[number];

export const QA_CHECKLIST_LABELS: Record<QAChecklistItem, string> = {
  companyNameCorrect: 'Företagsnamnet är korrekt',
  websiteCorrect: 'Webbadressen är korrekt',
  cityCorrect: 'Staden är korrekt',
  industryCorrect: 'Branschen är korrekt',
  competitorsCorrect: 'Konkurrenterna är korrekta',
  promptTestsCompleted: 'Alla testfrågor är genomförda',
  noFakeSources: 'Inga påhittade källor',
  noUnsupportedClaims: 'Inga påståenden utan stöd',
  noRankingGuarantee: 'Ingen rankinggaranti',
  recommendationsSpecific: 'Rekommendationerna är specifika',
  disclaimerIncluded: 'Disclaimer ingår i rapporten',
  deliveryEmailReviewed: 'Leveransmail är granskat',
  approvedByAdmin: 'Godkänd av admin',
};

export type QAChecklistState = Record<QAChecklistItem, boolean>;

/**
 * A report may only be approved when every QA checklist item is true.
 */
export function qaChecklistComplete(checklist: Partial<QAChecklistState> | null): boolean {
  if (!checklist) return false;
  return QA_CHECKLIST_ITEMS.every((item) => checklist[item] === true);
}

export function missingQaItems(checklist: Partial<QAChecklistState> | null): QAChecklistItem[] {
  if (!checklist) return [...QA_CHECKLIST_ITEMS];
  return QA_CHECKLIST_ITEMS.filter((item) => checklist[item] !== true);
}
