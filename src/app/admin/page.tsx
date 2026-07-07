import Link from 'next/link';
import type { Metadata } from 'next';
import { prisma } from '@/lib/db';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { WorkflowBadge, PaymentBadge, PackageBadge, DemoBadge } from '@/components/admin/badges';
import { KanbanBoard } from '@/components/admin/kanban-board';
import { DashboardFilters } from '@/components/admin/dashboard-filters';
import {
  FULL_SNAPSHOT_PRICE_SEK,
  WORKFLOW_STATUS_LABELS,
  type WorkflowStatus,
} from '@/lib/constants';
import { formatDate, formatSek } from '@/lib/utils';

export const metadata: Metadata = { title: 'Admin' };

const NEXT_ACTION: Record<string, string> = {
  new_lead: 'Kvalificera och kontakta',
  preview_requested: 'Generera 5 preview-frågor',
  waiting_for_payment: 'Skicka betalningsförfrågan',
  paid: 'Kontrollera underlag',
  intake_complete: 'Starta produktion',
  in_production: 'Fyll i testresultat',
  qa_review: 'Slutför QA-checklistan',
  delivered: 'Följ upp med Fix Pack',
  follow_up: 'Skicka uppföljning',
  closed: '–',
};

type SearchParams = {
  view?: string;
  status?: string;
  package?: string;
  payment?: string;
  industry?: string;
  city?: string;
  today?: string;
};

export default async function AdminDashboard({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const where = {
    ...(sp.status ? { workflowStatus: sp.status } : {}),
    ...(sp.package ? { packageType: sp.package } : {}),
    ...(sp.payment ? { paymentStatus: sp.payment } : {}),
    ...(sp.industry ? { industry: { contains: sp.industry } } : {}),
    ...(sp.city ? { city: { contains: sp.city } } : {}),
    ...(sp.today === '1' ? { createdAt: { gte: startOfToday } } : {}),
  };

  const [businesses, kpis, paidThisMonth, industries, cities] = await Promise.all([
    prisma.business.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        companyName: true,
        industry: true,
        city: true,
        packageType: true,
        paymentStatus: true,
        workflowStatus: true,
        isDemo: true,
        createdAt: true,
      },
    }),
    prisma.business.groupBy({ by: ['workflowStatus'], _count: { _all: true } }),
    prisma.business.count({
      where: {
        paymentStatus: 'paid',
        packageType: 'full_snapshot',
        updatedAt: { gte: startOfMonth },
      },
    }),
    prisma.business.findMany({ select: { industry: true }, distinct: ['industry'] }),
    prisma.business.findMany({ select: { city: true }, distinct: ['city'] }),
  ]);

  const countFor = (statuses: string[]) =>
    kpis.filter((k) => statuses.includes(k.workflowStatus)).reduce((a, k) => a + k._count._all, 0);

  const kpiCards = [
    { label: 'Nya leads', value: countFor(['new_lead']) },
    { label: 'Preview-förfrågningar', value: countFor(['preview_requested']) },
    { label: 'Betalda ordrar', value: countFor(['paid', 'intake_complete']) },
    { label: 'I produktion', value: countFor(['in_production']) },
    { label: 'Väntar på QA', value: countFor(['qa_review']) },
    { label: 'Levererade', value: countFor(['delivered', 'follow_up']) },
    {
      label: 'Intäkter denna månad',
      value: formatSek(paidThisMonth * FULL_SNAPSHOT_PRICE_SEK),
    },
  ];

  const showKanban = sp.view === 'kanban';

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-navy">Översikt</h1>
        <div className="flex items-center gap-2">
          <Link href={showKanban ? '/admin' : '/admin?view=kanban'}>
            <Button variant="outline" size="sm">
              {showKanban ? 'Visa tabell' : 'Visa kanban'}
            </Button>
          </Link>
          <Link href="/admin/businesses/new">
            <Button variant="accent" size="sm">
              Nytt lead
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-7">
        {kpiCards.map((kpi) => (
          <Card key={kpi.label}>
            <CardContent className="p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-muted">{kpi.label}</p>
              <p className="mt-2 text-2xl font-bold text-navy">{kpi.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {showKanban ? (
        <KanbanBoard
          businesses={businesses.map((b) => ({
            id: b.id,
            companyName: b.companyName,
            city: b.city,
            packageType: b.packageType,
            paymentStatus: b.paymentStatus,
            workflowStatus: b.workflowStatus,
            isDemo: b.isDemo,
          }))}
        />
      ) : (
        <Card>
          <CardContent className="space-y-4 p-4 sm:p-6">
            <DashboardFilters
              industries={industries.map((i) => i.industry)}
              cities={cities.map((c) => c.city)}
            />
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Företag</TableHead>
                  <TableHead>Bransch</TableHead>
                  <TableHead>Stad</TableHead>
                  <TableHead>Paket</TableHead>
                  <TableHead>Betalning</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Skapad</TableHead>
                  <TableHead>Nästa åtgärd</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {businesses.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={9} className="py-10 text-center text-muted">
                      Inga företag matchar filtren.
                    </TableCell>
                  </TableRow>
                )}
                {businesses.map((b) => (
                  <TableRow key={b.id}>
                    <TableCell className="font-medium text-navy">
                      <span className="flex items-center gap-2">
                        {b.companyName} <DemoBadge isDemo={b.isDemo} />
                      </span>
                    </TableCell>
                    <TableCell>{b.industry}</TableCell>
                    <TableCell>{b.city}</TableCell>
                    <TableCell>
                      <PackageBadge type={b.packageType} />
                    </TableCell>
                    <TableCell>
                      <PaymentBadge status={b.paymentStatus} />
                    </TableCell>
                    <TableCell>
                      <WorkflowBadge status={b.workflowStatus} />
                    </TableCell>
                    <TableCell className="text-muted">{formatDate(b.createdAt)}</TableCell>
                    <TableCell className="text-xs text-muted">
                      {NEXT_ACTION[b.workflowStatus] ?? '–'}
                    </TableCell>
                    <TableCell>
                      <Link href={`/admin/businesses/${b.id}`}>
                        <Button variant="outline" size="sm">
                          Öppna
                        </Button>
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {!showKanban && (
        <p className="text-xs text-muted">
          {businesses.length} företag visas. Statusflöde:{' '}
          {Object.values(WORKFLOW_STATUS_LABELS as Record<WorkflowStatus, string>).join(' → ')}.
        </p>
      )}
    </div>
  );
}
