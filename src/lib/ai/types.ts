// Context types shared by the AI provider abstraction and the deterministic
// fallback generators.

export type QuestionContext = {
  companyName: string;
  industry: string;
  city: string;
  mainServices?: string | null;
  competitors: string[];
  count: number;
  /** Questions that already exist – generators must avoid duplicates. */
  existingQuestions?: string[];
};

export type CompletedTest = {
  question: string;
  aiSystem: string;
  customerMentioned: 'yes' | 'no' | 'partial';
  customerPosition?: string | null;
  competitorsMentioned?: string | null;
  answerSummary?: string | null;
  sourcesOrSignals?: string | null;
};

export type ReportContext = {
  companyName: string;
  industry: string;
  city: string;
  websiteUrl: string;
  competitors: string[];
  completedTests: CompletedTest[];
};

export type RecommendationDraft = {
  priority: 'high' | 'medium' | 'low';
  category: string;
  actionTitle: string;
  actionDescription: string;
  whyItMatters: string;
  expectedImpact: string;
  difficulty: 'easy' | 'medium' | 'hard';
  owner: 'customer' | 'us' | 'external_developer';
};

export type ReportDraft = {
  reportTitle: string;
  executiveSummary: string;
  visibilityScore: number;
  totalQuestionsTested: number;
  customerMentionsCount: number;
  competitorMentionsCount: number;
  strongestCompetitor: string;
  keyFindings: string[];
  missingSignals: string[];
  recommendedActionsText: string;
  thirtyDayPlan: string;
  competitorComparison: string;
  recommendations: RecommendationDraft[];
};

export type EmailContext = {
  contactName: string;
  companyName: string;
  industry: string;
  city: string;
  service?: string | null;
  senderName: string;
  emailSignature?: string | null;
  // Preview delivery
  previewMentions?: number;
  previewTotal?: number;
  competitorsSeen?: string;
  mainGap?: string;
  // Full report delivery
  visibilityScore?: number;
  totalQuestionsTested?: number;
  customerMentionsCount?: number;
  strongestCompetitor?: string;
  findings?: string[];
  // Payment
  paymentLink?: string;
  priceText?: string;
};

export type EmailDraftContent = {
  subject: string;
  body: string;
};

export interface AiProvider {
  readonly name: string;
  generateQuestions(ctx: QuestionContext): Promise<string[]>;
  generateReportDraft(ctx: ReportContext): Promise<ReportDraft>;
  generateEmailDraft(type: string, ctx: EmailContext): Promise<EmailDraftContent>;
}
