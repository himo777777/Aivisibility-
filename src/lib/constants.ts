// Shared enum-like value lists (SQLite has no native enums – these are the
// single source of truth, enforced via Zod in src/lib/zod-schemas.ts).

export const USER_ROLES = ['visitor', 'customer', 'admin'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const PACKAGE_TYPES = ['free_preview', 'full_snapshot', 'fix_pack'] as const;
export type PackageType = (typeof PACKAGE_TYPES)[number];

export const PAYMENT_STATUSES = ['unpaid', 'pending', 'paid', 'refunded'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const WORKFLOW_STATUSES = [
  'new_lead',
  'preview_requested',
  'waiting_for_payment',
  'paid',
  'intake_complete',
  'in_production',
  'qa_review',
  'delivered',
  'follow_up',
  'closed',
] as const;
export type WorkflowStatus = (typeof WORKFLOW_STATUSES)[number];

export const AI_SYSTEMS = [
  'ChatGPT',
  'Claude',
  'Gemini',
  'Perplexity',
  'GoogleAIOverview',
  'Other',
] as const;
export type AiSystem = (typeof AI_SYSTEMS)[number];

export const CUSTOMER_MENTIONED = ['yes', 'no', 'partial', 'not_tested'] as const;
export type CustomerMentioned = (typeof CUSTOMER_MENTIONED)[number];

export const REPORT_STATUSES = ['draft', 'qa_needed', 'approved', 'delivered'] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

export const ACTION_PRIORITIES = ['high', 'medium', 'low'] as const;
export const ACTION_CATEGORIES = [
  'website',
  'google_business_profile',
  'reviews',
  'local_seo',
  'content',
  'faq',
  'schema',
  'external_mentions',
  'trust_signals',
  'other',
] as const;
export const ACTION_DIFFICULTIES = ['easy', 'medium', 'hard'] as const;
export const ACTION_OWNERS = ['customer', 'us', 'external_developer'] as const;
export const ACTION_STATUSES = ['not_started', 'in_progress', 'done'] as const;

export const EMAIL_TYPES = [
  'outreach',
  'preview_delivery',
  'payment_request',
  'full_report_delivery',
  'follow_up',
  'upsell',
] as const;
export type EmailType = (typeof EMAIL_TYPES)[number];

export const EMAIL_STATUSES = ['draft', 'approved', 'sent', 'cancelled'] as const;

export const LEAD_SOURCE_TYPES = [
  'manual',
  'Google',
  'LinkedIn',
  'directory',
  'referral',
  'agency_partner',
  'other',
] as const;

export const FIXPACK_STATUSES = ['draft', 'sent', 'accepted', 'declined'] as const;

export const REPORT_LANGUAGES = ['Swedish', 'English'] as const;

export const QUESTION_COUNTS = [5, 10, 15, 25, 50] as const;

// ---------------------------------------------------------------------------
// Pricing
// ---------------------------------------------------------------------------

export const FULL_SNAPSHOT_PRICE_SEK = 4900;

// ---------------------------------------------------------------------------
// Swedish labels
// ---------------------------------------------------------------------------

export const WORKFLOW_STATUS_LABELS: Record<WorkflowStatus, string> = {
  new_lead: 'Nytt lead',
  preview_requested: 'Preview begärd',
  waiting_for_payment: 'Väntar på betalning',
  paid: 'Betald',
  intake_complete: 'Underlag komplett',
  in_production: 'I produktion',
  qa_review: 'QA-granskning',
  delivered: 'Levererad',
  follow_up: 'Uppföljning',
  closed: 'Avslutad',
};

// Customer-facing status messages (spec-mandated wording)
export const CUSTOMER_STATUS_MESSAGES: Record<WorkflowStatus, string> = {
  new_lead: 'Din förfrågan är mottagen.',
  preview_requested: 'Din kostnadsfria preview är mottagen.',
  waiting_for_payment: 'Vi väntar på betalning innan analysen startar.',
  paid: 'Betalning mottagen. Analysen förbereds.',
  intake_complete: 'Ditt underlag är komplett.',
  in_production: 'Analysen pågår.',
  qa_review: 'Rapporten kvalitetssäkras.',
  delivered: 'Rapporten är levererad.',
  follow_up: 'Vi följer upp om du vill ha hjälp med åtgärderna.',
  closed: 'Ärendet är avslutat.',
};

export const PACKAGE_LABELS: Record<PackageType, string> = {
  free_preview: 'Free Preview',
  full_snapshot: 'Full Snapshot',
  fix_pack: 'Fix Pack',
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  unpaid: 'Ej betald',
  pending: 'Väntar',
  paid: 'Betald',
  refunded: 'Återbetald',
};

export const CUSTOMER_MENTIONED_LABELS: Record<CustomerMentioned, string> = {
  yes: 'Ja',
  no: 'Nej',
  partial: 'Delvis',
  not_tested: 'Ej testad',
};

export const REPORT_STATUS_LABELS: Record<ReportStatus, string> = {
  draft: 'Utkast',
  qa_needed: 'QA krävs',
  approved: 'Godkänd',
  delivered: 'Levererad',
};

export const EMAIL_TYPE_LABELS: Record<EmailType, string> = {
  outreach: 'Outreach',
  preview_delivery: 'Preview-leverans',
  payment_request: 'Betalningsförfrågan',
  full_report_delivery: 'Rapportleverans',
  follow_up: 'Uppföljning',
  upsell: 'Merförsäljning',
};

export const ACTION_CATEGORY_LABELS: Record<(typeof ACTION_CATEGORIES)[number], string> = {
  website: 'Hemsida',
  google_business_profile: 'Google Business-profil',
  reviews: 'Recensioner',
  local_seo: 'Lokal SEO',
  content: 'Innehåll',
  faq: 'FAQ',
  schema: 'Schema-markup',
  external_mentions: 'Externa omnämnanden',
  trust_signals: 'Förtroendesignaler',
  other: 'Övrigt',
};

export const ACTION_PRIORITY_LABELS: Record<(typeof ACTION_PRIORITIES)[number], string> = {
  high: 'Hög',
  medium: 'Medel',
  low: 'Låg',
};

export const ACTION_DIFFICULTY_LABELS: Record<(typeof ACTION_DIFFICULTIES)[number], string> = {
  easy: 'Enkel',
  medium: 'Medel',
  hard: 'Svår',
};

export const ACTION_OWNER_LABELS: Record<(typeof ACTION_OWNERS)[number], string> = {
  customer: 'Kund',
  us: 'Vi',
  external_developer: 'Extern utvecklare',
};

export const EMAIL_STATUS_LABELS: Record<(typeof EMAIL_STATUSES)[number], string> = {
  draft: 'Utkast',
  approved: 'Godkänd',
  sent: 'Skickad',
  cancelled: 'Avbruten',
};

export const FIXPACK_STATUS_LABELS: Record<(typeof FIXPACK_STATUSES)[number], string> = {
  draft: 'Utkast',
  sent: 'Skickad',
  accepted: 'Accepterad',
  declined: 'Avböjd',
};

// ---------------------------------------------------------------------------
// Fixed report texts (spec-mandated wording)
// ---------------------------------------------------------------------------

export const METHODOLOGY_NOTE =
  'Analysen bygger på ett definierat antal testfrågor som simulerar hur potentiella kunder kan fråga AI system om leverantörer i aktuell bransch och stad. Resultatet ska ses som en praktisk marknadsförings och synlighetsanalys, inte som en definitiv rankingmätning.';

export const LIMITATION_NOTE =
  'AI svar kan variera över tid, mellan användare och mellan system. Rapporten visar observerade mönster vid testtillfället och identifierar digitala signaler som sannolikt påverkar synlighet.';

export const REPORT_DISCLAIMER =
  'Denna rapport är en synlighets och marknadsföringsanalys baserad på testade frågor och observerade offentliga signaler. Rapporten garanterar inte ranking, trafik, leads, försäljning eller placering i något AI system.';

export const PUBLIC_DISCLAIMER =
  'Detta är en marknadsförings och synlighetsanalys. Rapporten garanterar inte ranking, trafik, leads, försäljning eller placering i något AI system. Resultaten bygger på definierade testfrågor och observerade mönster vid analystillfället.';

export function interpretVisibilityScore(score: number): string {
  if (score <= 20) return 'mycket låg synlighet';
  if (score <= 40) return 'låg synlighet';
  if (score <= 60) return 'måttlig synlighet';
  if (score <= 80) return 'stark synlighet';
  return 'mycket stark synlighet';
}

// Lead quality scoring guide (shown in admin UI)
export const LEAD_QUALITY_GUIDE: Record<number, string> = {
  5: 'Premium lokalt företag, högt kundvärde, svag synlighet, tydlig kontakt-e-post.',
  4: 'Bra företag, tydlig nisch, sannolik budget.',
  3: 'Möjlig match.',
  2: 'Låg budget eller oklart behov.',
  1: 'Ingen bra match.',
};
