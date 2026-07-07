'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { updateFixPackProposal } from '@/lib/actions/fixpack';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { FIXPACK_STATUS_LABELS } from '@/lib/constants';
import { formatDateTime } from '@/lib/utils';

type Proposal = {
  id: string;
  selectedActions: string | null;
  estimatedEffort: string | null;
  proposedPrice: string | null;
  proposalText: string | null;
  status: string;
  createdAt: string;
};

export function FixPackSection({ proposals }: { proposals: Proposal[] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [openId, setOpenId] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, Proposal>>({});
  const [error, setError] = useState<string | null>(null);

  if (proposals.length === 0) {
    return (
      <p className="text-sm text-muted">
        Inga Fix Pack-förslag ännu. Skapa via snabbåtgärderna när rapporten är levererad.
      </p>
    );
  }

  const save = (id: string) => {
    const draft = drafts[id];
    if (!draft) return;
    setError(null);
    startTransition(async () => {
      const result = await updateFixPackProposal(id, {
        selectedActions: draft.selectedActions ?? '',
        estimatedEffort: draft.estimatedEffort ?? '',
        proposedPrice: draft.proposedPrice ?? '',
        proposalText: draft.proposalText ?? '',
        status: draft.status,
      });
      if (!result.ok) setError(result.error ?? 'Kunde inte spara.');
      else
        setDrafts((d) => {
          const next = { ...d };
          delete next[id];
          return next;
        });
      router.refresh();
    });
  };

  return (
    <div className="space-y-3">
      {error && <p className="rounded-lg bg-danger-bg p-3 text-sm text-danger">{error}</p>}
      {proposals.map((p) => {
        const current = drafts[p.id] ?? p;
        const isOpen = openId === p.id;
        const statusLabel =
          FIXPACK_STATUS_LABELS[p.status as keyof typeof FIXPACK_STATUS_LABELS] ?? p.status;
        return (
          <div key={p.id} className="rounded-lg border border-line bg-white">
            <button
              type="button"
              className="flex w-full cursor-pointer items-center justify-between gap-3 p-3 text-left"
              onClick={() => setOpenId(isOpen ? null : p.id)}
            >
              <div>
                <p className="text-sm font-medium text-navy">
                  Fix Pack-förslag · {current.proposedPrice || 'Offert'}
                </p>
                <p className="mt-0.5 text-xs text-muted">Skapat {formatDateTime(p.createdAt)}</p>
              </div>
              <Badge variant={p.status === 'accepted' ? 'accent' : p.status === 'declined' ? 'danger' : 'muted'}>
                {statusLabel}
              </Badge>
            </button>
            {isOpen && (
              <div className="space-y-3 border-t border-line p-4">
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-muted">Föreslaget pris</label>
                    <Input
                      value={current.proposedPrice ?? ''}
                      onChange={(e) => setDrafts((d) => ({ ...d, [p.id]: { ...current, proposedPrice: e.target.value } }))}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-muted">Uppskattad insats</label>
                    <Input
                      value={current.estimatedEffort ?? ''}
                      placeholder="Ex. 15–20 timmar"
                      onChange={(e) => setDrafts((d) => ({ ...d, [p.id]: { ...current, estimatedEffort: e.target.value } }))}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-muted">Status</label>
                    <Select
                      value={current.status}
                      onChange={(e) => setDrafts((d) => ({ ...d, [p.id]: { ...current, status: e.target.value } }))}
                    >
                      {Object.entries(FIXPACK_STATUS_LABELS).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted">Valda åtgärder</label>
                  <Textarea
                    rows={4}
                    value={current.selectedActions ?? ''}
                    onChange={(e) => setDrafts((d) => ({ ...d, [p.id]: { ...current, selectedActions: e.target.value } }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted">Förslagstext</label>
                  <Textarea
                    rows={8}
                    value={current.proposalText ?? ''}
                    onChange={(e) => setDrafts((d) => ({ ...d, [p.id]: { ...current, proposalText: e.target.value } }))}
                  />
                </div>
                <Button size="sm" variant="accent" disabled={isPending || !drafts[p.id]} onClick={() => save(p.id)}>
                  Spara förslag
                </Button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
