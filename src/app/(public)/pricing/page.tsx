import Link from 'next/link';
import type { Metadata } from 'next';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { PUBLIC_DISCLAIMER } from '@/lib/constants';

export const metadata: Metadata = { title: 'Priser' };

function Feature({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2 text-sm text-foreground">
      <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
      <span>{children}</span>
    </li>
  );
}

export default function PricingPage() {
  return (
    <div className="bg-section">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <h1 className="text-4xl font-bold tracking-tight text-navy">Priser</h1>
        <p className="mt-4 max-w-2xl text-base text-muted">
          Börja med en kostnadsfri preview eller gå direkt på den fulla analysen. Alla rapporter
          kvalitetssäkras manuellt innan leverans.
        </p>

        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          {/* Free Preview */}
          <Card className="flex flex-col">
            <CardHeader>
              <CardTitle className="text-navy">Free Preview</CardTitle>
              <p className="mt-2 text-4xl font-bold text-navy">0 kr</p>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col">
              <ul className="space-y-3">
                <Feature>5 AI frågor</Feature>
                <Feature>1 konkurrent</Feature>
                <Feature>Kort sammanfattning</Feature>
                <Feature>Ingen full rapport</Feature>
              </ul>
              <div className="mt-auto pt-8">
                <Link href="/free-preview">
                  <Button variant="outline" className="w-full">
                    Få gratis preview
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>

          {/* Full Snapshot */}
          <Card className="flex flex-col border-2 border-accent shadow-lg">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-navy">Full Snapshot</CardTitle>
                <Badge variant="accent">Mest valt</Badge>
              </div>
              <p className="mt-2 text-4xl font-bold text-navy">
                4 900 kr <span className="text-base font-normal text-muted">exkl. moms</span>
              </p>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col">
              <ul className="space-y-3">
                <Feature>25 AI frågor</Feature>
                <Feature>3 konkurrenter</Feature>
                <Feature>Synlighetspoäng</Feature>
                <Feature>Konkurrentjämförelse</Feature>
                <Feature>PDF-liknande rapportvy</Feature>
                <Feature>10 prioriterade åtgärder</Feature>
                <Feature>30 dagars handlingsplan</Feature>
                <Feature>Leverans inom 48 timmar efter betalning och komplett underlag</Feature>
              </ul>
              <div className="mt-auto pt-8">
                <Link href="/full-snapshot">
                  <Button variant="accent" className="w-full">
                    Beställ Full Snapshot
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>

          {/* Fix Pack */}
          <Card className="flex flex-col">
            <CardHeader>
              <CardTitle className="text-navy">Fix Pack</CardTitle>
              <p className="mt-2 text-4xl font-bold text-navy">Offert</p>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col">
              <ul className="space-y-3">
                <Feature>Hjälp att åtgärda rapportens viktigaste punkter</Feature>
                <Feature>Prioriterade åtgärder genomförda av oss eller partner</Feature>
                <Feature>Offert baserad på er rapport</Feature>
              </ul>
              <div className="mt-auto pt-8">
                <Link href="/full-snapshot">
                  <Button variant="outline" className="w-full">
                    Börja med Full Snapshot
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>

        <p className="mt-12 rounded-xl border border-line bg-white p-6 text-sm leading-relaxed text-muted">
          {PUBLIC_DISCLAIMER}
        </p>
      </div>
    </div>
  );
}
