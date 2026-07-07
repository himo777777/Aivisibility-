'use client';

import { useState, useTransition } from 'react';
import { requestFixPackQuote } from '@/lib/actions/fixpack';
import { Button } from '@/components/ui/button';

export function FixPackCta({ businessId }: { businessId: string }) {
  const [isPending, startTransition] = useTransition();
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const request = () => {
    setError(null);
    startTransition(async () => {
      const result = await requestFixPackQuote(businessId);
      if (result.ok) setDone(true);
      else setError(result.error ?? 'Något gick fel.');
    });
  };

  return (
    <div className="no-print mt-12 rounded-xl border-2 border-accent bg-accent/5 p-6 text-center">
      <p className="text-lg font-semibold text-navy">
        Vill ni att vi hjälper er åtgärda de viktigaste punkterna?
      </p>
      <p className="mt-2 text-sm text-muted">
        Med ett Fix Pack genomför vi de prioriterade åtgärderna tillsammans med er. Ni får en
        offert baserad på rapportens innehåll – ingen bindning.
      </p>
      {done ? (
        <p className="mt-4 rounded-lg bg-accent/10 p-3 text-sm font-medium text-accent-dark">
          Tack! Vi återkommer med en offert på Fix Pack.
        </p>
      ) : (
        <Button variant="accent" size="lg" className="mt-4" disabled={isPending} onClick={request}>
          {isPending ? 'Skickar…' : 'Begär offert på Fix Pack'}
        </Button>
      )}
      {error && <p className="mt-3 text-sm text-danger">{error}</p>}
    </div>
  );
}
