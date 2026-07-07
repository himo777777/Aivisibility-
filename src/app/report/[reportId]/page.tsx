import { notFound, redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { prisma } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { getAppSettings } from '@/lib/actions/settings';
import { interpretVisibilityScore } from '@/lib/constants';
import { ReportToolbar } from '@/components/report/report-toolbar';
import { FixPackCta } from '@/components/report/fixpack-cta';
import { formatDate } from '@/lib/utils';

export const metadata: Metadata = { title: 'Rapport' };

function Section({ nr, title, children }: { nr: number; title: string; children: React.ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="flex items-baseline gap-3 border-b-2 border-navy pb-2 text-xl font-bold text-navy">
        <span className="text-sm font-semibold text-accent">{String(nr).padStart(2, '0')}</span>
        {title}
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Lines({ text }: { text: string | null }) {
  if (!text) return <p className="text-sm text-muted">–</p>;
  const lines = text.split('\n').filter((l) => l.trim().length > 0);
  return (
    <ul className="space-y-2">
      {lines.map((line, i) => (
        <li key={i} className="flex items-start gap-2 text-sm leading-relaxed">
          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
          <span>{line.replace(/^\s*[-*•]\s*/, '')}</span>
        </li>
      ))}
    </ul>
  );
}

export default async function ReportViewPage({
  params,
}: {
  params: Promise<{ reportId: string }>;
}) {
  const { reportId } = await params;
  const session = await getSession();
  if (!session) redirect(`/login?next=/report/${reportId}`);

  const report = await prisma.report.findUnique({
    where: { id: reportId },
    include: {
      business: {
        select: {
          id: true,
          companyName: true,
          websiteUrl: true,
          industry: true,
          city: true,
          isDemo: true,
          userId: true,
          contactEmail: true,
          competitors: { select: { competitorName: true } },
          // Customer-facing question list – no raw answers or internal fields.
          promptTests: {
            where: { customerMentioned: { in: ['yes', 'no', 'partial'] } },
            select: { question: true, aiSystem: true, customerMentioned: true },
            orderBy: { createdAt: 'asc' },
          },
        },
      },
      actionRecommendations: { orderBy: [{ priority: 'asc' }, { createdAt: 'asc' }] },
    },
  });
  if (!report) notFound();

  const isAdmin = session.role === 'admin';
  const isOwner =
    report.business.userId === session.userId ||
    report.business.contactEmail.toLowerCase() === session.email.toLowerCase();

  if (!isAdmin && !isOwner) notFound();
  // Customers only see delivered reports; admin can preview any status.
  if (!isAdmin && report.reportStatus !== 'delivered') notFound();

  const settings = await getAppSettings();
  const interpretation = interpretVisibilityScore(report.visibilityScore);

  const priorityOrder = { high: 0, medium: 1, low: 2 } as Record<string, number>;
  const recommendations = [...report.actionRecommendations].sort(
    (a, b) => (priorityOrder[a.priority] ?? 3) - (priorityOrder[b.priority] ?? 3)
  );

  const mentionLabel: Record<string, string> = { yes: 'Ja', no: 'Nej', partial: 'Delvis' };

  return (
    <div className="min-h-screen bg-section py-8 print:bg-white print:py-0">
      <ReportToolbar isAdmin={isAdmin} businessId={report.business.id} />

      <div className="print-page mx-auto max-w-4xl rounded-xl border border-line bg-white shadow-md">
        {/* Cover */}
        <div className="rounded-t-xl bg-navy px-8 py-12 text-white sm:px-12">
          {report.business.isDemo && (
            <p className="mb-4 inline-block rounded-full bg-amber-bg px-3 py-1 text-xs font-bold text-amber">
              DEMO-RAPPORT – fiktiva exempeldata
            </p>
          )}
          <p className="text-sm uppercase tracking-widest text-white/60">
            {settings.companyName || 'AI Visibility Snapshot'}
          </p>
          <h1 className="mt-3 text-3xl font-bold leading-tight sm:text-4xl">{report.reportTitle}</h1>
          <p className="mt-4 text-white/80">
            {report.business.industry} · {report.business.city} · {formatDate(report.updatedAt)}
          </p>
          <div className="mt-8 flex flex-wrap items-end gap-8">
            <div>
              <p className="text-xs uppercase tracking-wide text-white/60">Synlighetspoäng</p>
              <p className="text-5xl font-bold text-white">
                {report.visibilityScore}
                <span className="text-2xl text-white/60">/100</span>
              </p>
              <p className="mt-1 text-sm capitalize text-white/80">{interpretation}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-white/60">Testade frågor</p>
              <p className="text-3xl font-bold">{report.totalQuestionsTested}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-white/60">Ni syntes i</p>
              <p className="text-3xl font-bold">
                {report.customerMentionsCount}
                <span className="text-lg text-white/60"> frågor</span>
              </p>
            </div>
          </div>
        </div>

        <div className="px-8 py-6 sm:px-12 sm:py-10">
          {/* 1. Sammanfattning */}
          <Section nr={1} title="Sammanfattning">
            <p className="text-sm leading-relaxed">{report.executiveSummary ?? '–'}</p>
          </Section>

          {/* 2. Testupplägg */}
          <Section nr={2} title="Testupplägg">
            <p className="text-sm leading-relaxed">
              Vi testade {report.totalQuestionsTested} frågor som potentiella kunder kan ställa
              till AI-system om {report.business.industry.toLowerCase()} i {report.business.city}.
              Frågorna täcker sex kategorier: bästa leverantör, jämförelser, köpnära frågor,
              lokala rekommendationer, problemlösning samt förtroende och kvalitet.
              {report.business.competitors.length > 0 && (
                <>
                  {' '}
                  Följande konkurrenter ingick i jämförelsen:{' '}
                  {report.business.competitors.map((c) => c.competitorName).join(', ')}.
                </>
              )}
            </p>
          </Section>

          {/* 3. Synlighetspoäng */}
          <Section nr={3} title="Synlighetspoäng">
            <div className="rounded-xl bg-section p-6">
              <div className="flex items-center gap-6">
                <p className="text-5xl font-bold text-navy">
                  {report.visibilityScore}
                  <span className="text-2xl text-muted">/100</span>
                </p>
                <div>
                  <p className="text-sm font-semibold capitalize text-navy">{interpretation}</p>
                  <p className="mt-1 text-xs text-muted">
                    Poängen beräknas som (helt nämnd + 0,5 × delvis nämnd) / antal slutförda
                    testfrågor × 100.
                  </p>
                </div>
              </div>
              <div className="mt-4 h-3 overflow-hidden rounded-full bg-white">
                <div
                  className="h-full rounded-full bg-accent"
                  style={{ width: `${report.visibilityScore}%` }}
                />
              </div>
            </div>
          </Section>

          {/* 4. Frågor som testades */}
          <Section nr={4} title="Frågor som testades">
            {report.business.promptTests.length === 0 ? (
              <p className="text-sm text-muted">Frågelistan redovisas i bilagan.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
                      <th className="py-2 pr-3">Fråga</th>
                      <th className="py-2 pr-3">AI-system</th>
                      <th className="py-2">Ni nämndes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.business.promptTests.map((t, i) => (
                      <tr key={i} className="border-b border-line/60">
                        <td className="py-2 pr-3">{t.question}</td>
                        <td className="py-2 pr-3 text-muted">{t.aiSystem}</td>
                        <td className="py-2">
                          <span
                            className={
                              t.customerMentioned === 'yes'
                                ? 'font-medium text-accent-dark'
                                : t.customerMentioned === 'partial'
                                  ? 'font-medium text-amber'
                                  : 'font-medium text-danger'
                            }
                          >
                            {mentionLabel[t.customerMentioned] ?? t.customerMentioned}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Section>

          {/* 5. Kundens synlighet */}
          <Section nr={5} title="Kundens synlighet">
            <Lines text={report.keyFindings} />
          </Section>

          {/* 6. Konkurrenter som syntes oftare */}
          <Section nr={6} title="Konkurrenter som syntes oftare">
            {report.strongestCompetitor ? (
              <p className="text-sm leading-relaxed">
                Starkast synlig konkurrent i testet var{' '}
                <strong className="text-navy">{report.strongestCompetitor}</strong>. Totalt
                observerades {report.competitorMentionsCount} konkurrentomnämnanden i de testade
                frågorna.
              </p>
            ) : (
              <p className="text-sm leading-relaxed">
                Ingen enskild konkurrent dominerade AI-svaren i de testade frågorna. Totalt
                observerades {report.competitorMentionsCount} konkurrentomnämnanden.
              </p>
            )}
          </Section>

          {/* 7. Sannolika orsaker */}
          <Section nr={7} title="Sannolika orsaker">
            <p className="text-sm leading-relaxed">
              Mönstren i de testade frågorna kan tyda på skillnader i digitala signaler mellan er
              och de konkurrenter som syntes oftare – till exempel recensionsvolym, närvaro i
              lokala kataloger och listor, strukturerat webbinnehåll och aktivitet på
              företagsprofiler. Detta är observationer vid analystillfället, inte en fullständig
              teknisk granskning.
            </p>
          </Section>

          {/* 8. Största digitala luckor */}
          <Section nr={8} title="Största digitala luckor">
            <Lines text={report.missingSignals} />
          </Section>

          {/* 9. Prioriterade åtgärder */}
          <Section nr={9} title="Prioriterade åtgärder">
            {recommendations.length > 0 ? (
              <div className="space-y-3">
                {recommendations.map((r, i) => (
                  <div key={r.id} className="rounded-lg border border-line p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-navy text-xs font-bold text-white">
                        {i + 1}
                      </span>
                      <p className="text-sm font-semibold text-navy">{r.actionTitle}</p>
                      <span
                        className={
                          r.priority === 'high'
                            ? 'rounded-full bg-danger-bg px-2 py-0.5 text-xs font-medium text-danger'
                            : r.priority === 'medium'
                              ? 'rounded-full bg-amber-bg px-2 py-0.5 text-xs font-medium text-amber'
                              : 'rounded-full bg-section px-2 py-0.5 text-xs font-medium text-muted'
                        }
                      >
                        {r.priority === 'high' ? 'Hög prioritet' : r.priority === 'medium' ? 'Medel' : 'Låg'}
                      </span>
                    </div>
                    {r.actionDescription && (
                      <p className="mt-2 text-sm leading-relaxed">{r.actionDescription}</p>
                    )}
                    {r.whyItMatters && (
                      <p className="mt-1 text-xs text-muted">Varför: {r.whyItMatters}</p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <Lines text={report.recommendedActionsText} />
            )}
          </Section>

          {/* 10. 30 dagars handlingsplan */}
          <Section nr={10} title="30 dagars handlingsplan">
            <Lines text={report.thirtyDayPlan} />
          </Section>

          {/* 11. Begränsningar och metodnotering */}
          <Section nr={11} title="Begränsningar och metodnotering">
            <div className="space-y-3 text-sm leading-relaxed text-muted">
              {report.methodologyNote && <p>{report.methodologyNote}</p>}
              {report.limitationNote && <p>{report.limitationNote}</p>}
              {report.disclaimer && (
                <p className="rounded-lg border border-line bg-section p-4 font-medium text-foreground">
                  {report.disclaimer}
                </p>
              )}
            </div>
          </Section>

          {/* Fix Pack CTA – only on delivered reports, hidden in print */}
          {report.reportStatus === 'delivered' && (
            <FixPackCta businessId={report.business.id} />
          )}
        </div>
      </div>
    </div>
  );
}
