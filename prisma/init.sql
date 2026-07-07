-- AI Visibility Snapshot – SQLite DDL matching prisma/schema.prisma.
-- Used by scripts/apply-schema.ts (offline fallback for `prisma db push`,
-- which requires downloading the Prisma schema-engine binary).

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS "User" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "name" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "passwordHash" TEXT NOT NULL,
  "role" TEXT NOT NULL DEFAULT 'visitor',
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "User_email_key" ON "User"("email");

CREATE TABLE IF NOT EXISTS "Business" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "companyName" TEXT NOT NULL,
  "websiteUrl" TEXT NOT NULL,
  "industry" TEXT NOT NULL,
  "city" TEXT NOT NULL,
  "country" TEXT NOT NULL DEFAULT 'Sverige',
  "contactName" TEXT NOT NULL,
  "contactEmail" TEXT NOT NULL,
  "phone" TEXT,
  "mainServices" TEXT,
  "targetCustomerType" TEXT,
  "preferredReportLanguage" TEXT NOT NULL DEFAULT 'Swedish',
  "packageType" TEXT NOT NULL DEFAULT 'free_preview',
  "paymentStatus" TEXT NOT NULL DEFAULT 'unpaid',
  "workflowStatus" TEXT NOT NULL DEFAULT 'new_lead',
  "isDemo" BOOLEAN NOT NULL DEFAULT false,
  "notes" TEXT,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  "userId" TEXT,
  CONSTRAINT "Business_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "Business_workflowStatus_idx" ON "Business"("workflowStatus");
CREATE INDEX IF NOT EXISTS "Business_packageType_idx" ON "Business"("packageType");
CREATE INDEX IF NOT EXISTS "Business_paymentStatus_idx" ON "Business"("paymentStatus");

CREATE TABLE IF NOT EXISTS "Competitor" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "businessId" TEXT NOT NULL,
  "competitorName" TEXT NOT NULL,
  "competitorWebsite" TEXT,
  "competitorCity" TEXT,
  "notes" TEXT,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  CONSTRAINT "Competitor_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "Competitor_businessId_idx" ON "Competitor"("businessId");

CREATE TABLE IF NOT EXISTS "PromptTest" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "businessId" TEXT NOT NULL,
  "question" TEXT NOT NULL,
  "aiSystem" TEXT NOT NULL DEFAULT 'Other',
  "customerMentioned" TEXT NOT NULL DEFAULT 'not_tested',
  "customerPosition" TEXT,
  "competitorsMentioned" TEXT,
  "answerSummary" TEXT,
  "sourcesOrSignals" TEXT,
  "rawAnswer" TEXT,
  "notes" TEXT,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  CONSTRAINT "PromptTest_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "PromptTest_businessId_idx" ON "PromptTest"("businessId");
CREATE INDEX IF NOT EXISTS "PromptTest_customerMentioned_idx" ON "PromptTest"("customerMentioned");

CREATE TABLE IF NOT EXISTS "Report" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "businessId" TEXT NOT NULL,
  "reportTitle" TEXT NOT NULL,
  "executiveSummary" TEXT,
  "visibilityScore" INTEGER NOT NULL DEFAULT 0,
  "totalQuestionsTested" INTEGER NOT NULL DEFAULT 0,
  "customerMentionsCount" INTEGER NOT NULL DEFAULT 0,
  "competitorMentionsCount" INTEGER NOT NULL DEFAULT 0,
  "strongestCompetitor" TEXT,
  "keyFindings" TEXT,
  "missingSignals" TEXT,
  "recommendedActionsText" TEXT,
  "thirtyDayPlan" TEXT,
  "methodologyNote" TEXT,
  "limitationNote" TEXT,
  "disclaimer" TEXT,
  "reportStatus" TEXT NOT NULL DEFAULT 'draft',
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  CONSTRAINT "Report_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "Report_businessId_idx" ON "Report"("businessId");

CREATE TABLE IF NOT EXISTS "ActionRecommendation" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "reportId" TEXT NOT NULL,
  "priority" TEXT NOT NULL DEFAULT 'medium',
  "category" TEXT NOT NULL DEFAULT 'other',
  "actionTitle" TEXT NOT NULL,
  "actionDescription" TEXT,
  "whyItMatters" TEXT,
  "expectedImpact" TEXT,
  "difficulty" TEXT NOT NULL DEFAULT 'medium',
  "owner" TEXT NOT NULL DEFAULT 'customer',
  "status" TEXT NOT NULL DEFAULT 'not_started',
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  CONSTRAINT "ActionRecommendation_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "Report" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "ActionRecommendation_reportId_idx" ON "ActionRecommendation"("reportId");

CREATE TABLE IF NOT EXISTS "EmailDraft" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "businessId" TEXT NOT NULL,
  "emailType" TEXT NOT NULL,
  "subject" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'draft',
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "approvedAt" DATETIME,
  "sentAt" DATETIME,
  CONSTRAINT "EmailDraft_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "EmailDraft_businessId_idx" ON "EmailDraft"("businessId");

CREATE TABLE IF NOT EXISTS "LeadSource" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "businessId" TEXT NOT NULL,
  "sourceType" TEXT NOT NULL DEFAULT 'other',
  "sourceUrl" TEXT,
  "leadQualityScore" INTEGER NOT NULL DEFAULT 3,
  "notes" TEXT,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  CONSTRAINT "LeadSource_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "LeadSource_businessId_idx" ON "LeadSource"("businessId");

CREATE TABLE IF NOT EXISTS "QAChecklist" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "reportId" TEXT NOT NULL,
  "companyNameCorrect" BOOLEAN NOT NULL DEFAULT false,
  "websiteCorrect" BOOLEAN NOT NULL DEFAULT false,
  "cityCorrect" BOOLEAN NOT NULL DEFAULT false,
  "industryCorrect" BOOLEAN NOT NULL DEFAULT false,
  "competitorsCorrect" BOOLEAN NOT NULL DEFAULT false,
  "promptTestsCompleted" BOOLEAN NOT NULL DEFAULT false,
  "noFakeSources" BOOLEAN NOT NULL DEFAULT false,
  "noUnsupportedClaims" BOOLEAN NOT NULL DEFAULT false,
  "noRankingGuarantee" BOOLEAN NOT NULL DEFAULT false,
  "recommendationsSpecific" BOOLEAN NOT NULL DEFAULT false,
  "disclaimerIncluded" BOOLEAN NOT NULL DEFAULT false,
  "deliveryEmailReviewed" BOOLEAN NOT NULL DEFAULT false,
  "approvedByAdmin" BOOLEAN NOT NULL DEFAULT false,
  "approvedAt" DATETIME,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  CONSTRAINT "QAChecklist_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "Report" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "QAChecklist_reportId_key" ON "QAChecklist"("reportId");

CREATE TABLE IF NOT EXISTS "FixPackProposal" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "businessId" TEXT NOT NULL,
  "reportId" TEXT,
  "selectedActions" TEXT,
  "estimatedEffort" TEXT,
  "proposedPrice" TEXT,
  "proposalText" TEXT,
  "status" TEXT NOT NULL DEFAULT 'draft',
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  CONSTRAINT "FixPackProposal_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "FixPackProposal_businessId_idx" ON "FixPackProposal"("businessId");

CREATE TABLE IF NOT EXISTS "AppSettings" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "ownerName" TEXT NOT NULL DEFAULT '',
  "companyName" TEXT NOT NULL DEFAULT 'AI Visibility Snapshot',
  "contactEmail" TEXT NOT NULL DEFAULT '',
  "phone" TEXT NOT NULL DEFAULT '',
  "website" TEXT NOT NULL DEFAULT '',
  "defaultReportLanguage" TEXT NOT NULL DEFAULT 'Swedish',
  "paymentLinkFullSnapshot" TEXT NOT NULL DEFAULT '',
  "paymentLinkFixPack" TEXT NOT NULL DEFAULT '',
  "defaultDeliveryTime" TEXT NOT NULL DEFAULT '48 timmar efter betalning och komplett underlag',
  "emailSignature" TEXT NOT NULL DEFAULT '',
  "disclaimerText" TEXT NOT NULL DEFAULT '',
  "vatNote" TEXT NOT NULL DEFAULT 'Alla priser anges exkl. moms.',
  "logoUrl" TEXT NOT NULL DEFAULT '',
  "primaryColor" TEXT NOT NULL DEFAULT '#0f2440',
  "accentColor" TEXT NOT NULL DEFAULT '#1a9e6e',
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL
);
