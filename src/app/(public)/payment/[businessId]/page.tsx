import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { prisma } from '@/lib/db';
import { getAppSettings } from '@/lib/actions/settings';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FULL_SNAPSHOT_PRICE_SEK } from '@/lib/constants';
import { formatSek } from '@/lib/utils';

export const metadata: Metadata = { title: 'Betalning' };

export default async function PaymentPage({
  params,
}: {
  params: Promise<{ businessId: string }>;
}) {
  const { businessId } = await params;

  // Public confirmation page – only non-sensitive order fields are selected.
  const business = await prisma.business.findUnique({
    where: { id: businessId },
    select: {
      id: true,
      companyName: true,
      packageType: true,
      paymentStatus: true,
      contactEmail: true,
    },
  });
  if (!business || business.packageType !== 'full_snapshot') notFound();

  const settings = await getAppSettings();
  const paymentLink = settings.paymentLinkFullSnapshot;

  return (
    <div className="bg-section">
      <div className="mx-auto max-w-2xl px-4 py-20 sm:px-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl text-navy">Din beställning är mottagen</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="rounded-lg bg-section p-4">
              <p className="text-sm text-muted">Beställning</p>
              <p className="mt-1 font-medium text-navy">
                AI Visibility Snapshot – Full Snapshot för {business.companyName}
              </p>
              <p className="mt-3 text-sm text-muted">Pris</p>
              <p className="mt-1 text-2xl font-bold text-navy">
                {formatSek(FULL_SNAPSHOT_PRICE_SEK)}{' '}
                <span className="text-sm font-normal text-muted">exkl. moms</span>
              </p>
            </div>

            {business.paymentStatus === 'paid' ? (
              <p className="rounded-lg bg-accent/10 p-4 text-sm text-accent-dark">
                Betalningen är registrerad. Analysen förbereds – du får uppdateringar via e-post.
              </p>
            ) : paymentLink ? (
              <div className="space-y-3">
                <a href={paymentLink} target="_blank" rel="noopener noreferrer">
                  <Button variant="accent" size="lg" className="w-full">
                    Gå till betalning
                  </Button>
                </a>
                <p className="text-xs text-muted">
                  Betalningen hanteras av vår betalleverantör. Analysen startar när betalningen är
                  registrerad och underlaget är komplett.
                </p>
              </div>
            ) : (
              <div className="rounded-lg border border-line bg-amber-bg/40 p-4">
                <p className="text-sm font-medium text-navy">Betalning via faktura</p>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  Vi skickar betalningsinstruktioner till {business.contactEmail} inom kort.
                  Analysen startar när betalningen är registrerad och underlaget är komplett.
                  Leverans sker inom 48 timmar därefter.
                </p>
              </div>
            )}

            <p className="text-xs leading-relaxed text-muted">
              Detta är en marknadsförings- och synlighetsanalys. Rapporten garanterar inte ranking,
              trafik, leads, försäljning eller placering i något AI-system.
            </p>

            <Link href="/" className="block">
              <Button variant="outline" className="w-full">
                Tillbaka till startsidan
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
