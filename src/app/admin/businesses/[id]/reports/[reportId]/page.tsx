import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { prisma } from '@/lib/db';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ReportStatusBadge } from '@/components/admin/badges';
import { ReportEditor } from '@/components/admin/report-editor';
import { QaChecklistForm } from '@/components/admin/qa-checklist-form';
import { RecommendationsEditor } from '@/components/admin/recommendations-editor';
import { QA_CHECKLIST_ITEMS, type QAChecklistItem } from '@/lib/guardrails';
import { interpretVisibilityScore } from '@/lib/constants';

export const metadata: Metadata = { title: 'Rapport' };

export default async function ReportAdminPage({
  params,
}: {
  params: Promise<{ id: string; reportId: string }>;
}) {
  const { id, reportId } = await params;

  const report = await prisma.report.findUnique({
    where: { id: reportId },
    include: {
      business: { select: { id: true, companyName: true } },
      actionRecommendations: { orderBy: { createdAt: 'asc' } },
      qaChecklist: true,
    },
  });
  if (!report || report.business.id !== id) notFound();

  const checklistValues = Object.fromEntries(
    QA_CHECKLIST_ITEMS.map((item) => [
      item,
      report.qaChecklist ? report.qaChecklist[item] === true : false,
    ])
  ) as Record<QAChecklistItem, boolean>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy">{report.reportTitle}</h1>
          <p className="mt-1 flex items-center gap-2 text-sm text-muted">
            {report.business.companyName} · Poäng {report.visibilityScore}/100 (
            {interpretVisibilityScore(report.visibilityScore)}) <ReportStatusBadge status={report.reportStatus} />
          </p>
        </div>
        <div className="flex gap-2">
          <Link href={`/report/${report.id}`} target="_blank">
            <Button variant="accent" size="sm">
              Öppna rapportvy
            </Button>
          </Link>
          <Link href={`/admin/businesses/${id}`}>
            <Button variant="outline" size="sm">
              Till företaget
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base text-navy">Redigera rapport</CardTitle>
            </CardHeader>
            <CardContent>
              <ReportEditor
                report={{
                  id: report.id,
                  reportTitle: report.reportTitle,
                  executiveSummary: report.executiveSummary,
                  visibilityScore: report.visibilityScore,
                  totalQuestionsTested: report.totalQuestionsTested,
                  customerMentionsCount: report.customerMentionsCount,
                  competitorMentionsCount: report.competitorMentionsCount,
                  strongestCompetitor: report.strongestCompetitor,
                  keyFindings: report.keyFindings,
                  missingSignals: report.missingSignals,
                  recommendedActionsText: report.recommendedActionsText,
                  thirtyDayPlan: report.thirtyDayPlan,
                  methodologyNote: report.methodologyNote,
                  limitationNote: report.limitationNote,
                  disclaimer: report.disclaimer,
                  reportStatus: report.reportStatus,
                }}
              />
            </CardContent>
          </Card>
        </div>
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base text-navy">QA-checklista</CardTitle>
            </CardHeader>
            <CardContent>
              <QaChecklistForm
                reportId={report.id}
                checklist={checklistValues}
                approvedAt={report.qaChecklist?.approvedAt?.toISOString() ?? null}
              />
            </CardContent>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base text-navy">Åtgärdsrekommendationer</CardTitle>
        </CardHeader>
        <CardContent>
          <RecommendationsEditor
            recommendations={report.actionRecommendations.map((r) => ({
              id: r.id,
              priority: r.priority,
              category: r.category,
              actionTitle: r.actionTitle,
              actionDescription: r.actionDescription,
              whyItMatters: r.whyItMatters,
              expectedImpact: r.expectedImpact,
              difficulty: r.difficulty,
              owner: r.owner,
              status: r.status,
            }))}
          />
        </CardContent>
      </Card>
    </div>
  );
}
