import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { prisma } from '@/lib/db';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  WorkflowBadge,
  PaymentBadge,
  PackageBadge,
  DemoBadge,
  ReportStatusBadge,
} from '@/components/admin/badges';
import { QuickActions } from '@/components/admin/quick-actions';
import { PromptTestEditor } from '@/components/admin/prompt-test-editor';
import { CompetitorsSection } from '@/components/admin/competitors-section';
import { EmailDraftsSection } from '@/components/admin/email-drafts-section';
import { NotesEditor } from '@/components/admin/notes-editor';
import { FixPackSection } from '@/components/admin/fixpack-section';
import { BusinessEditForm } from '@/components/admin/business-edit-form';
import { calculateVisibilityScore } from '@/lib/guardrails';
import { formatDate, formatDateTime } from '@/lib/utils';

export const metadata: Metadata = { title: 'Företag' };

export default async function BusinessDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const business = await prisma.business.findUnique({
    where: { id },
    include: {
      competitors: { orderBy: { createdAt: 'asc' } },
      promptTests: { orderBy: { createdAt: 'asc' } },
      reports: { orderBy: { createdAt: 'desc' } },
      emailDrafts: { orderBy: { createdAt: 'desc' } },
      leadSources: { orderBy: { createdAt: 'asc' } },
      fixPackProposals: { orderBy: { createdAt: 'desc' } },
    },
  });
  if (!business) notFound();

  // Provisional metrics
  const tests = business.promptTests;
  const yes = tests.filter((t) => t.customerMentioned === 'yes').length;
  const no = tests.filter((t) => t.customerMentioned === 'no').length;
  const partial = tests.filter((t) => t.customerMentioned === 'partial').length;
  const completed = yes + no + partial;
  const untested = tests.length - completed;
  const completionPct = tests.length > 0 ? Math.round((completed / tests.length) * 100) : 0;
  const provisionalScore = calculateVisibilityScore({ yes, no, partial });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-navy">{business.companyName}</h1>
            <DemoBadge isDemo={business.isDemo} />
          </div>
          <p className="mt-1 text-sm text-muted">
            {business.industry} · {business.city} ·{' '}
            <a href={business.websiteUrl} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
              {business.websiteUrl}
            </a>
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <PackageBadge type={business.packageType} />
            <PaymentBadge status={business.paymentStatus} />
            <WorkflowBadge status={business.workflowStatus} />
          </div>
        </div>
        <Link href="/admin">
          <Button variant="outline" size="sm">
            Till översikten
          </Button>
        </Link>
      </div>

      {/* Quick actions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base text-navy">Snabbåtgärder</CardTitle>
        </CardHeader>
        <CardContent>
          <QuickActions
            businessId={business.id}
            packageType={business.packageType}
            paymentStatus={business.paymentStatus}
            hasQuestions={tests.length > 0}
            questions={tests.map((t) => t.question)}
          />
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* 1. Business overview */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base text-navy">Företagsöversikt</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              <div>
                <dt className="text-xs text-muted">Kontaktperson</dt>
                <dd className="font-medium">{business.contactName || '–'}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">E-post</dt>
                <dd className="font-medium">{business.contactEmail}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Telefon</dt>
                <dd className="font-medium">{business.phone ?? '–'}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Land</dt>
                <dd className="font-medium">{business.country}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-xs text-muted">Huvudtjänster</dt>
                <dd className="font-medium">{business.mainServices ?? '–'}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Målgrupp</dt>
                <dd className="font-medium">{business.targetCustomerType ?? '–'}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Rapportspråk</dt>
                <dd className="font-medium">
                  {business.preferredReportLanguage === 'Swedish' ? 'Svenska' : 'Engelska'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Skapad</dt>
                <dd className="font-medium">{formatDate(business.createdAt)}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Leadkälla</dt>
                <dd className="font-medium">
                  {business.leadSources[0]
                    ? `${business.leadSources[0].sourceType} (kvalitet ${business.leadSources[0].leadQualityScore}/5)`
                    : '–'}
                </dd>
              </div>
            </dl>
            <div className="mt-4">
              <BusinessEditForm
                business={{
                  id: business.id,
                  companyName: business.companyName,
                  websiteUrl: business.websiteUrl,
                  industry: business.industry,
                  city: business.city,
                  country: business.country,
                  contactName: business.contactName,
                  contactEmail: business.contactEmail,
                  phone: business.phone,
                  mainServices: business.mainServices,
                  targetCustomerType: business.targetCustomerType,
                  preferredReportLanguage: business.preferredReportLanguage,
                  packageType: business.packageType,
                }}
              />
            </div>
          </CardContent>
        </Card>

        {/* 5. Provisional metrics */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base text-navy">Preliminära mätvärden</CardTitle>
          </CardHeader>
          <CardContent>
            {tests.length === 0 ? (
              <p className="text-sm text-muted">Inga testfrågor genererade ännu.</p>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-lg bg-section p-3">
                    <p className="text-xs text-muted">Totalt frågor</p>
                    <p className="text-xl font-bold text-navy">{tests.length}</p>
                  </div>
                  <div className="rounded-lg bg-section p-3">
                    <p className="text-xs text-muted">Slutförda</p>
                    <p className="text-xl font-bold text-navy">{completed}</p>
                  </div>
                  <div className="rounded-lg bg-section p-3">
                    <p className="text-xs text-muted">Otestade</p>
                    <p className="text-xl font-bold text-navy">{untested}</p>
                  </div>
                  <div className="rounded-lg bg-section p-3">
                    <p className="text-xs text-muted">Slutförandegrad</p>
                    <p className="text-xl font-bold text-navy">{completionPct}%</p>
                  </div>
                  <div className="rounded-lg bg-section p-3">
                    <p className="text-xs text-muted">Kund nämnd</p>
                    <p className="text-xl font-bold text-accent-dark">{yes}</p>
                  </div>
                  <div className="rounded-lg bg-section p-3">
                    <p className="text-xs text-muted">Ej nämnd</p>
                    <p className="text-xl font-bold text-danger">{no}</p>
                  </div>
                  <div className="rounded-lg bg-section p-3">
                    <p className="text-xs text-muted">Delvis nämnd</p>
                    <p className="text-xl font-bold text-amber">{partial}</p>
                  </div>
                  <div className="rounded-lg bg-navy p-3">
                    <p className="text-xs text-white/70">Preliminär synlighet</p>
                    <p className="text-xl font-bold text-white">
                      {provisionalScore === null ? '–' : `${provisionalScore}%`}
                    </p>
                  </div>
                </div>
                {completed === 0 ? (
                  <p className="mt-3 text-sm text-muted">Inga testresultat är inmatade ännu.</p>
                ) : (
                  <p className="mt-3 rounded-lg bg-amber-bg p-3 text-xs text-amber">
                    Preliminär synlighet baserad endast på ifyllda testresultat. Slutlig poäng
                    skapas i rapportfasen.
                  </p>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* 2. Competitors */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base text-navy">Konkurrenter</CardTitle>
        </CardHeader>
        <CardContent>
          <CompetitorsSection
            businessId={business.id}
            competitors={business.competitors.map((c) => ({
              id: c.id,
              competitorName: c.competitorName,
              competitorWebsite: c.competitorWebsite,
              competitorCity: c.competitorCity,
            }))}
          />
        </CardContent>
      </Card>

      {/* 3+4. PromptTests + bulk editor */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base text-navy">Testfrågor och resultat</CardTitle>
        </CardHeader>
        <CardContent>
          <PromptTestEditor
            businessId={business.id}
            tests={tests.map((t) => ({
              id: t.id,
              question: t.question,
              aiSystem: t.aiSystem,
              customerMentioned: t.customerMentioned,
              customerPosition: t.customerPosition,
              competitorsMentioned: t.competitorsMentioned,
              answerSummary: t.answerSummary,
              sourcesOrSignals: t.sourcesOrSignals,
              rawAnswer: t.rawAnswer,
              notes: t.notes,
            }))}
          />
        </CardContent>
      </Card>

      {/* 6. Reports */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base text-navy">Rapporter</CardTitle>
        </CardHeader>
        <CardContent>
          {business.reports.length === 0 ? (
            <p className="text-sm text-muted">
              Ingen rapport ännu. Generera ett utkast via snabbåtgärderna när testresultaten är
              inmatade.
            </p>
          ) : (
            <div className="space-y-2">
              {business.reports.map((r) => (
                <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line p-3">
                  <div>
                    <p className="text-sm font-medium text-navy">{r.reportTitle}</p>
                    <p className="text-xs text-muted">
                      Poäng {r.visibilityScore}/100 · {r.totalQuestionsTested} frågor · Skapad{' '}
                      {formatDateTime(r.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <ReportStatusBadge status={r.reportStatus} />
                    <Link href={`/admin/businesses/${business.id}/reports/${r.id}`}>
                      <Button variant="outline" size="sm">
                        Öppna rapport och QA
                      </Button>
                    </Link>
                    <Link href={`/report/${r.id}`} target="_blank">
                      <Button variant="ghost" size="sm">
                        Förhandsgranska
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* 8. Email drafts */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base text-navy">Mailutkast</CardTitle>
        </CardHeader>
        <CardContent>
          <EmailDraftsSection
            drafts={business.emailDrafts.map((d) => ({
              id: d.id,
              emailType: d.emailType,
              subject: d.subject,
              body: d.body,
              status: d.status,
              createdAt: d.createdAt.toISOString(),
              approvedAt: d.approvedAt?.toISOString() ?? null,
              sentAt: d.sentAt?.toISOString() ?? null,
            }))}
          />
        </CardContent>
      </Card>

      {/* Fix Pack */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base text-navy">Fix Pack-förslag</CardTitle>
        </CardHeader>
        <CardContent>
          <FixPackSection
            proposals={business.fixPackProposals.map((p) => ({
              id: p.id,
              selectedActions: p.selectedActions,
              estimatedEffort: p.estimatedEffort,
              proposedPrice: p.proposedPrice,
              proposalText: p.proposalText,
              status: p.status,
              createdAt: p.createdAt.toISOString(),
            }))}
          />
        </CardContent>
      </Card>

      {/* 9. Internal notes */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base text-navy">Interna noteringar</CardTitle>
        </CardHeader>
        <CardContent>
          <NotesEditor businessId={business.id} notes={business.notes ?? ''} />
        </CardContent>
      </Card>
    </div>
  );
}
