'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { addCompetitor, deleteCompetitor } from '@/lib/actions/competitors';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

type Competitor = {
  id: string;
  competitorName: string;
  competitorWebsite: string | null;
  competitorCity: string | null;
};

export function CompetitorsSection({
  businessId,
  competitors,
}: {
  businessId: string;
  competitors: Competitor[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [name, setName] = useState('');
  const [website, setWebsite] = useState('');
  const [error, setError] = useState<string | null>(null);

  const add = () => {
    setError(null);
    startTransition(async () => {
      const result = await addCompetitor(businessId, {
        competitorName: name,
        competitorWebsite: website,
      });
      if (!result.ok) setError(result.error ?? 'Kunde inte lägga till.');
      else {
        setName('');
        setWebsite('');
      }
      router.refresh();
    });
  };

  const remove = (id: string) => {
    if (!window.confirm('Ta bort konkurrenten?')) return;
    startTransition(async () => {
      await deleteCompetitor(id);
      router.refresh();
    });
  };

  return (
    <div className="space-y-3">
      {competitors.length === 0 && (
        <p className="text-sm text-muted">Inga konkurrenter registrerade.</p>
      )}
      {competitors.map((c) => (
        <div key={c.id} className="flex items-center justify-between rounded-lg border border-line p-3">
          <div>
            <p className="text-sm font-medium text-navy">{c.competitorName}</p>
            <p className="text-xs text-muted">
              {c.competitorWebsite ?? 'Ingen hemsida angiven'}
              {c.competitorCity ? ` · ${c.competitorCity}` : ''}
            </p>
          </div>
          <Button variant="ghost" size="sm" className="text-danger" onClick={() => remove(c.id)}>
            Ta bort
          </Button>
        </div>
      ))}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <Input
          className="h-9 w-48 text-xs"
          placeholder="Konkurrentens namn"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <Input
          className="h-9 w-48 text-xs"
          placeholder="Hemsida (valfritt)"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
        <Button variant="outline" size="sm" disabled={isPending || name.trim().length === 0} onClick={add}>
          Lägg till
        </Button>
      </div>
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  );
}
