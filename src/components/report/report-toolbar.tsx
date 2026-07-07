'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';

export function ReportToolbar({ isAdmin, businessId }: { isAdmin: boolean; businessId: string }) {
  return (
    <div className="no-print mx-auto mb-6 flex max-w-4xl items-center justify-between px-4">
      <Link href={isAdmin ? `/admin/businesses/${businessId}` : '/dashboard'}>
        <Button variant="outline" size="sm">
          Tillbaka
        </Button>
      </Link>
      <Button variant="accent" size="sm" onClick={() => window.print()}>
        Skriv ut / Spara som PDF
      </Button>
    </div>
  );
}
