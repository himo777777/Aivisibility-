import { z } from 'zod';
import {
  ACTION_CATEGORIES,
  ACTION_DIFFICULTIES,
  ACTION_OWNERS,
  ACTION_PRIORITIES,
  ACTION_STATUSES,
  AI_SYSTEMS,
  CUSTOMER_MENTIONED,
  EMAIL_STATUSES,
  EMAIL_TYPES,
  FIXPACK_STATUSES,
  LEAD_SOURCE_TYPES,
  PACKAGE_TYPES,
  PAYMENT_STATUSES,
  REPORT_LANGUAGES,
  REPORT_STATUSES,
  WORKFLOW_STATUSES,
} from './constants';

// ---------------------------------------------------------------------------
// Shared field helpers
// ---------------------------------------------------------------------------

export const websiteUrlSchema = z
  .string()
  .trim()
  .min(1, 'Webbadress krävs')
  .transform((v) => (/^https?:\/\//i.test(v) ? v : `https://${v}`))
  .pipe(z.string().url('Ogiltig webbadress'));

const optionalWebsiteUrl = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v && v.length > 0 ? (/^https?:\/\//i.test(v) ? v : `https://${v}`) : undefined))
  .pipe(z.string().url('Ogiltig webbadress').optional());

export const emailSchema = z.string().trim().email('Ogiltig e-postadress');

const nonEmpty = (msg: string) => z.string().trim().min(1, msg);

// ---------------------------------------------------------------------------
// Public forms
// ---------------------------------------------------------------------------

export const freePreviewSchema = z.object({
  companyName: nonEmpty('Företagsnamn krävs'),
  websiteUrl: websiteUrlSchema,
  industry: nonEmpty('Bransch krävs'),
  city: nonEmpty('Stad krävs'),
  country: z.string().trim().default('Sverige'),
  contactName: nonEmpty('Kontaktperson krävs'),
  contactEmail: emailSchema,
  mainService: z.string().trim().optional(),
  competitorName: z.string().trim().optional(),
  competitorWebsite: optionalWebsiteUrl,
  consent: z.literal(true, { error: 'Du måste godkänna att vi kontaktar dig.' }),
});
export type FreePreviewInput = z.infer<typeof freePreviewSchema>;

export const fullSnapshotSchema = z.object({
  companyName: nonEmpty('Företagsnamn krävs'),
  websiteUrl: websiteUrlSchema,
  industry: nonEmpty('Bransch krävs'),
  city: nonEmpty('Stad krävs'),
  country: z.string().trim().default('Sverige'),
  contactName: nonEmpty('Kontaktperson krävs'),
  contactEmail: emailSchema,
  phone: z.string().trim().optional(),
  mainServices: nonEmpty('Beskriv era huvudtjänster'),
  targetCustomerType: z.string().trim().optional(),
  competitor1Name: nonEmpty('Minst en konkurrent krävs'),
  competitor1Website: optionalWebsiteUrl,
  competitor2Name: z.string().trim().optional(),
  competitor2Website: optionalWebsiteUrl,
  competitor3Name: z.string().trim().optional(),
  competitor3Website: optionalWebsiteUrl,
  preferredReportLanguage: z.enum(REPORT_LANGUAGES).default('Swedish'),
  specialNotes: z.string().trim().optional(),
  consent: z.literal(true, { error: 'Du måste godkänna att vi kontaktar dig.' }),
  disclaimerAccepted: z.literal(true, {
    error: 'Du måste bekräfta att analysen inte innebär någon rankinggaranti.',
  }),
});
export type FullSnapshotInput = z.infer<typeof fullSnapshotSchema>;

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Lösenord krävs'),
});
export type LoginInput = z.infer<typeof loginSchema>;

// ---------------------------------------------------------------------------
// Admin: manual lead
// ---------------------------------------------------------------------------

export const manualLeadSchema = z.object({
  companyName: nonEmpty('Företagsnamn krävs'),
  websiteUrl: websiteUrlSchema,
  industry: nonEmpty('Bransch krävs'),
  city: nonEmpty('Stad krävs'),
  country: z.string().trim().default('Sverige'),
  contactName: z.string().trim().default(''),
  contactEmail: emailSchema,
  phone: z.string().trim().optional(),
  packageType: z.enum(PACKAGE_TYPES).default('free_preview'),
  sourceType: z.enum(LEAD_SOURCE_TYPES).default('manual'),
  sourceUrl: z.string().trim().optional(),
  leadQualityScore: z.coerce.number().int().min(1).max(5).default(3),
  notes: z.string().trim().optional(),
});
export type ManualLeadInput = z.infer<typeof manualLeadSchema>;

export const businessUpdateSchema = z.object({
  companyName: nonEmpty('Företagsnamn krävs'),
  websiteUrl: websiteUrlSchema,
  industry: nonEmpty('Bransch krävs'),
  city: nonEmpty('Stad krävs'),
  country: z.string().trim().default('Sverige'),
  contactName: z.string().trim().default(''),
  contactEmail: emailSchema,
  phone: z.string().trim().optional(),
  mainServices: z.string().trim().optional(),
  targetCustomerType: z.string().trim().optional(),
  preferredReportLanguage: z.enum(REPORT_LANGUAGES).default('Swedish'),
  packageType: z.enum(PACKAGE_TYPES),
  notes: z.string().trim().optional(),
});

export const competitorSchema = z.object({
  competitorName: nonEmpty('Konkurrentens namn krävs'),
  competitorWebsite: optionalWebsiteUrl,
  competitorCity: z.string().trim().optional(),
  notes: z.string().trim().optional(),
});

// ---------------------------------------------------------------------------
// Workflow / payment transitions
// ---------------------------------------------------------------------------

export const workflowStatusSchema = z.enum(WORKFLOW_STATUSES);
export const paymentStatusSchema = z.enum(PAYMENT_STATUSES);

// ---------------------------------------------------------------------------
// PromptTest
// ---------------------------------------------------------------------------

export const promptTestUpdateSchema = z.object({
  question: nonEmpty('Fråga krävs'),
  aiSystem: z.enum(AI_SYSTEMS),
  rawAnswer: z.string().optional().default(''),
  customerMentioned: z.enum(CUSTOMER_MENTIONED),
  customerPosition: z.string().trim().optional(),
  competitorsMentioned: z.string().trim().optional(),
  answerSummary: z.string().trim().optional(),
  sourcesOrSignals: z.string().trim().optional(),
  notes: z.string().trim().optional(),
});
export type PromptTestUpdateInput = z.infer<typeof promptTestUpdateSchema>;

export const generateQuestionsSchema = z.object({
  businessId: z.string().min(1),
  count: z.coerce.number().int().refine((n) => [5, 10, 15, 25, 50].includes(n), {
    message: 'Antal måste vara 5, 10, 15, 25 eller 50',
  }),
  mode: z.enum(['append', 'replace']).default('append'),
});

// ---------------------------------------------------------------------------
// Report
// ---------------------------------------------------------------------------

export const reportUpdateSchema = z.object({
  reportTitle: nonEmpty('Rapporttitel krävs'),
  executiveSummary: z.string().trim().optional(),
  visibilityScore: z.coerce.number().int().min(0, 'Poäng måste vara 0–100').max(100, 'Poäng måste vara 0–100'),
  totalQuestionsTested: z.coerce.number().int().min(0),
  customerMentionsCount: z.coerce.number().int().min(0),
  competitorMentionsCount: z.coerce.number().int().min(0),
  strongestCompetitor: z.string().trim().optional(),
  keyFindings: z.string().trim().optional(),
  missingSignals: z.string().trim().optional(),
  recommendedActionsText: z.string().trim().optional(),
  thirtyDayPlan: z.string().trim().optional(),
  methodologyNote: z.string().trim().optional(),
  limitationNote: z.string().trim().optional(),
  disclaimer: z.string().trim().optional(),
});
export type ReportUpdateInput = z.infer<typeof reportUpdateSchema>;

export const reportStatusSchema = z.enum(REPORT_STATUSES);

export const actionRecommendationSchema = z.object({
  priority: z.enum(ACTION_PRIORITIES),
  category: z.enum(ACTION_CATEGORIES),
  actionTitle: nonEmpty('Titel krävs'),
  actionDescription: z.string().trim().optional(),
  whyItMatters: z.string().trim().optional(),
  expectedImpact: z.string().trim().optional(),
  difficulty: z.enum(ACTION_DIFFICULTIES),
  owner: z.enum(ACTION_OWNERS),
  status: z.enum(ACTION_STATUSES).default('not_started'),
});

// ---------------------------------------------------------------------------
// Email drafts
// ---------------------------------------------------------------------------

export const emailDraftSchema = z.object({
  emailType: z.enum(EMAIL_TYPES),
  subject: nonEmpty('Ämnesrad krävs'),
  body: nonEmpty('Innehåll krävs'),
});
export const emailStatusSchema = z.enum(EMAIL_STATUSES);

// ---------------------------------------------------------------------------
// Fix Pack
// ---------------------------------------------------------------------------

export const fixPackProposalSchema = z.object({
  selectedActions: z.string().trim().optional(),
  estimatedEffort: z.string().trim().optional(),
  proposedPrice: z.string().trim().optional(),
  proposalText: z.string().trim().optional(),
  status: z.enum(FIXPACK_STATUSES).default('draft'),
});

// ---------------------------------------------------------------------------
// App settings
// ---------------------------------------------------------------------------

export const appSettingsSchema = z.object({
  ownerName: z.string().trim().default(''),
  companyName: z.string().trim().default('AI Visibility Snapshot'),
  contactEmail: z.string().trim().email('Ogiltig e-postadress').or(z.literal('')).default(''),
  phone: z.string().trim().default(''),
  website: z.string().trim().default(''),
  defaultReportLanguage: z.enum(REPORT_LANGUAGES).default('Swedish'),
  paymentLinkFullSnapshot: z.string().trim().default(''),
  paymentLinkFixPack: z.string().trim().default(''),
  defaultDeliveryTime: z.string().trim().default(''),
  emailSignature: z.string().default(''),
  disclaimerText: z.string().default(''),
  vatNote: z.string().trim().default(''),
  logoUrl: z.string().trim().default(''),
  primaryColor: z.string().trim().default('#0f2440'),
  accentColor: z.string().trim().default('#1a9e6e'),
});
export type AppSettingsInput = z.infer<typeof appSettingsSchema>;
