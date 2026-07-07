'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import { assertAdmin } from '@/lib/auth';
import { getAiProvider } from '@/lib/ai/provider';
import {
  findBannedClaims,
  qaChecklistComplete,
  missingQaItems,
  QA_CHECKLIST_LABELS,
} from '@/lib/guardrails';
import { METHODOLOGY_NOTE, LIMITATION_NOTE, REPORT_DISCLAIMER } from '@/lib/constants';
import { actionRecommendationSchema, reportStatusSchema, reportUpdateSchema } from '@/lib/zod-schemas';
import type { ActionResult } from './types';

// ---------------------------------------------------------------------------
// Report draft generation (Flow 7) – uses ONLY completed PromptTests
// ---------------------------------------------------------------------------

export async function generateReportDraft(businessId: string): Promise<ActionResult> {
  await assertAdmin();

  const business = await prisma.business.findUnique({
    where: { id: businessId },
    include: { competitors: true, promptTests: true },
  });
  if (!business) return { ok: false, error: 'Företaget hittades inte.' };

  // Completed = classified result AND raw answer present.
  const completed = business.promptTests.filter(
    (t) =>
      ['yes', 'no', 'partial'].includes(t.customerMentioned) &&
      t.rawAnswer &&
      t.rawAnswer.trim().length > 0
  );

  if (completed.length === 0) {
    return {
      ok: false,
      error:
        'Inga slutförda testresultat finns. Rapporter kan endast genereras från frågor med inmatat rått AI-svar och klassificerat resultat.',
    };
  }

  const provider = getAiProvider();
  const draft = await provider.generateReportDraft({
    companyName: business.companyName,
    industry: business.industry,
    city: business.city,
    websiteUrl: business.websiteUrl,
    competitors: business.competitors.map((c) => c.competitorName),
    completedTests: completed.map((t) => ({
      question: t.question,
      aiSystem: t.aiSystem,
      customerMentioned: t.customerMentioned as 'yes' | 'no' | 'partial',
      customerPosition: t.customerPosition,
      competitorsMentioned: t.competitorsMentioned,
      answerSummary: t.answerSummary,
      sourcesOrSignals: t.sourcesOrSignals,
    })),
  });

  const report = await prisma.report.create({
    data: {
      businessId,
      reportTitle: draft.reportTitle,
      executiveSummary: draft.executiveSummary,
      visibilityScore: draft.visibilityScore,
      totalQuestionsTested: draft.totalQuestionsTested,
      customerMentionsCount: draft.customerMentionsCount,
      competitorMentionsCount: draft.competitorMentionsCount,
      strongestCompetitor: draft.strongestCompetitor || null,
      keyFindings: draft.keyFindings.join('\n'),
      missingSignals: draft.missingSignals.join('\n'),
      recommendedActionsText: draft.recommendedActionsText,
      thirtyDayPlan: draft.thirtyDayPlan,
      methodologyNote: METHODOLOGY_NOTE,
      limitationNote: LIMITATION_NOTE,
      disclaimer: REPORT_DISCLAIMER,
      reportStatus: 'draft',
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
          status: 'not_started',
        })),
      },
      qaChecklist: { create: {} },
    },
  });

  revalidatePath(`/admin/businesses/${businessId}`);
  return { ok: true, id: report.id };
}

// ---------------------------------------------------------------------------
// Report editing
// ---------------------------------------------------------------------------

export async function updateReport(
  reportId: string,
  input: Record<string, unknown>
): Promise<ActionResult> {
  await assertAdmin();

  const parsed = reportUpdateSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Ogiltiga fält.' };
  }
  const d = parsed.data;

  const report = await prisma.report.findUnique({
    where: { id: reportId },
    select: { businessId: true, reportStatus: true },
  });
  if (!report) return { ok: false, error: 'Rapporten hittades inte.' };

  const bannedIn = findBannedClaims(
    [d.executiveSummary, d.keyFindings, d.recommendedActionsText, d.thirtyDayPlan, d.missingSignals]
      .filter(Boolean)
      .join('\n')
  );

  await prisma.report.update({
    where: { id: reportId },
    data: {
      reportTitle: d.reportTitle,
      executiveSummary: d.executiveSummary || null,
      visibilityScore: d.visibilityScore,
      totalQuestionsTested: d.totalQuestionsTested,
      customerMentionsCount: d.customerMentionsCount,
      competitorMentionsCount: d.competitorMentionsCount,
      strongestCompetitor: d.strongestCompetitor || null,
      keyFindings: d.keyFindings || null,
      missingSignals: d.missingSignals || null,
      recommendedActionsText: d.recommendedActionsText || null,
      thirtyDayPlan: d.thirtyDayPlan || null,
      methodologyNote: d.methodologyNote || null,
      limitationNote: d.limitationNote || null,
      disclaimer: d.disclaimer || null,
    },
  });

  revalidatePath(`/admin/businesses/${report.businessId}`);
  return {
    ok: true,
    warning:
      bannedIn.length > 0
        ? `Varning: texten innehåller formuleringar som inte är tillåtna (${bannedIn.join(', ')}). Ta bort dem före QA-godkännande.`
        : undefined,
  };
}

// ---------------------------------------------------------------------------
// Report status transitions (Flows 8 & 9) – QA gate enforced server-side
// ---------------------------------------------------------------------------

export async function setReportStatus(reportId: string, status: string): Promise<ActionResult> {
  await assertAdmin();

  const parsed = reportStatusSchema.safeParse(status);
  if (!parsed.success) return { ok: false, error: 'Ogiltig rapportstatus.' };

  const report = await prisma.report.findUnique({
    where: { id: reportId },
    include: { qaChecklist: true },
  });
  if (!report) return { ok: false, error: 'Rapporten hittades inte.' };

  if (parsed.data === 'approved' || parsed.data === 'delivered') {
    if (!qaChecklistComplete(report.qaChecklist)) {
      const missing = missingQaItems(report.qaChecklist)
        .map((item) => QA_CHECKLIST_LABELS[item])
        .join(', ');
      return {
        ok: false,
        error: `Rapporten kan inte godkännas: QA-checklistan är inte komplett. Saknas: ${missing}.`,
      };
    }

    const banned = findBannedClaims(
      [
        report.executiveSummary,
        report.keyFindings,
        report.recommendedActionsText,
        report.thirtyDayPlan,
        report.missingSignals,
      ]
        .filter(Boolean)
        .join('\n')
    );
    if (banned.length > 0) {
      return {
        ok: false,
        error: `Rapporten innehåller otillåtna garantiformuleringar (${banned.join(', ')}) och kan inte godkännas.`,
      };
    }

    if (!report.disclaimer || report.disclaimer.trim().length === 0) {
      return { ok: false, error: 'Rapporten saknar disclaimer och kan inte godkännas.' };
    }
  }

  await prisma.report.update({
    where: { id: reportId },
    data: { reportStatus: parsed.data },
  });

  revalidatePath(`/admin/businesses/${report.businessId}`);
  revalidatePath('/dashboard');
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Action recommendations
// ---------------------------------------------------------------------------

export async function updateActionRecommendation(
  recommendationId: string,
  input: Record<string, unknown>
): Promise<ActionResult> {
  await assertAdmin();

  const parsed = actionRecommendationSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Ogiltiga fält.' };
  }
  const d = parsed.data;

  const rec = await prisma.actionRecommendation.findUnique({
    where: { id: recommendationId },
    include: { report: { select: { businessId: true } } },
  });
  if (!rec) return { ok: false, error: 'Rekommendationen hittades inte.' };

  await prisma.actionRecommendation.update({
    where: { id: recommendationId },
    data: {
      priority: d.priority,
      category: d.category,
      actionTitle: d.actionTitle,
      actionDescription: d.actionDescription || null,
      whyItMatters: d.whyItMatters || null,
      expectedImpact: d.expectedImpact || null,
      difficulty: d.difficulty,
      owner: d.owner,
      status: d.status,
    },
  });

  revalidatePath(`/admin/businesses/${rec.report.businessId}`);
  return { ok: true };
}
