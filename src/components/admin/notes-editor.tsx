'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { updateInternalNotes } from '@/lib/actions/leads';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

export function NotesEditor({ businessId, notes }: { businessId: string; notes: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [value, setValue] = useState(notes);
  const [saved, setSaved] = useState(false);

  const save = () => {
    startTransition(async () => {
      await updateInternalNotes(businessId, value);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      router.refresh();
    });
  };

  return (
    <div className="space-y-3">
      <Textarea
        rows={5}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Interna noteringar – visas aldrig för kunden."
      />
      <div className="flex items-center gap-3">
        <Button size="sm" disabled={isPending || value === notes} onClick={save}>
          {isPending ? 'Sparar…' : 'Spara noteringar'}
        </Button>
        {saved && <span className="text-xs text-accent-dark">Sparat.</span>}
      </div>
    </div>
  );
}
