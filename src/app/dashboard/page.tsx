import Link from 'next/link';
import type { Metadata } from 'next';
import { requireUser } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { getAppSettings } from '@/lib/actions/settings';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PackageBadge, PaymentBadge, WorkflowBadge } from '@/components/admin/badges';
import {
  CUSTOMER_STATUS_MESSAGES,
  PUBLIC_DISCLAIMER,
  type WorkflowStatus,
} from '@/lib/constants';

export const metadata: Metadata = { title: 'Min sida' };

export default async function CustomerDashboard() {
  const session = await requireUser();
  const settings = await getAppSettings();

  // Customer-safe selection ONLY: no rawAnswer, no internal notes, no email
  // drafts, no QA checklist, no internal prompt-test details.
  const businesses = await prisma.business.findMany({
    where: {
      OR: [{ userId: session.userId }, { contactEmail: session.email.toLowerCase() }],
    },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      companyName: true,
      websiteUrl: true,
      packageType: true,
      paymentStatus: true,
      workflowStatus: true,
      competitors: { select: { id: true, competitorName: true } },
      promptTests: { select: { customerMentioned: true } }, // counts only
      reports: {
        where: { reportStatus: 'delivered' },
        select: { id: true, reportTitle: true },
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-navy">Min sida</h1>

      {businesses.length === 0 && (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted">
            Vi hittade inget ärende kopplat till din inloggning. Kontakta oss på{' '}
            {settings.contactEmail || 'support'} så hjälper vi dig.
          </CardContent>
        </Card>
      )}

      {businesses.map((b) => {
        const total = b.promptTests.length;
        const tested = b.promptTests.filter((t) => t.customerMentioned !== 'not_tested').length;
        const progress = total > 0 ? Math.round((tested / total) * 100) : 0;
        const statusMessage =
          CUSTOMER_STATUS_MESSAGES[b.workflowStatus as WorkflowStatus] ?? 'Status okänd.';
        const deliveredReport = b.reports[0];

        return (
          <Card key={b.id}>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <CardTitle className="text-navy">{b.companyName}</CardTitle>
                <div className="flex flex-wrap gap-2">
                  <PackageBadge type={b.packageType} />
                  <PaymentBadge status={b.paymentStatus} />
                  <WorkflowBadge status={b.workflowStatus} />
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-5">
              <p className="rounded-lg bg-section p-4 text-sm font-medium text-navy">
                {statusMessage}
              </p>

              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <dt className="text-xs text-muted">Webbplats</dt>
                  <dd className="mt-0.5 text-sm font-medium">{b.websiteUrl}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Inskickade konkurrenter</dt>
                  <dd className="mt-0.5 text-sm font-medium">
                    {b.competitors.length > 0
                      ? b.competitors.map((c) => c.competitorName).join(', ')
                      : 'Inga angivna'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Planerade testfrågor</dt>
                  <dd className="mt-0.5 text-sm font-medium">{total}</dd>
                </div>
              </dl>

              {total > 0 && (
                <div>
                  <div className="flex items-center justify-between text-xs text-muted">
                    <span>Testning pågår</span>
                    <span>{progress}%</span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-section">
                    <div className="h-full rounded-full bg-accent" style={{ width: `${progress}%` }} />
                  </div>
                </div>
              )}

              <p className="text-sm text-muted">
                Beräknad leverans: {settings.defaultDeliveryTime || '48 timmar efter betalning och komplett underlag'}.
              </p>

              {deliveredReport ? (
                <div className="rounded-lg border border-accent/40 bg-accent/5 p-4">
                  <p className="text-sm font-semibold text-navy">Din rapport är levererad</p>
                  <p className="mt-1 text-sm text-muted">{deliveredReport.reportTitle}</p>
                  <Link href={`/report/${deliveredReport.id}`} className="mt-3 inline-block">
                    <Button variant="accent" size="sm">
                      Öppna rapporten
                    </Button>
                  </Link>
                </div>
              ) : (
                <p className="text-xs text-muted">
                  Rapporten publiceras här när den är kvalitetssäkrad och levererad.
                </p>
              )}

              <p className="border-t border-line pt-4 text-xs leading-relaxed text-muted">
                {PUBLIC_DISCLAIMER}
              </p>
              {settings.contactEmail && (
                <p className="text-xs text-muted">
                  Frågor? Kontakta oss på{' '}
                  <a href={`mailto:${settings.contactEmail}`} className="text-accent hover:underline">
                    {settings.contactEmail}
                  </a>
                  .
                </p>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
