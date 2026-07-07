'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { updateActionRecommendation } from '@/lib/actions/reports';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import {
  ACTION_CATEGORIES,
  ACTION_CATEGORY_LABELS,
  ACTION_DIFFICULTIES,
  ACTION_DIFFICULTY_LABELS,
  ACTION_OWNERS,
  ACTION_OWNER_LABELS,
  ACTION_PRIORITIES,
  ACTION_PRIORITY_LABELS,
  ACTION_STATUSES,
} from '@/lib/constants';

export type RecommendationRow = {
  id: string;
  priority: string;
  category: string;
  actionTitle: string;
  actionDescription: string | null;
  whyItMatters: string | null;
  expectedImpact: string | null;
  difficulty: string;
  owner: string;
  status: string;
};

export function RecommendationsEditor({ recommendations }: { recommendations: RecommendationRow[] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [openId, setOpenId] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, RecommendationRow>>({});
  const [error, setError] = useState<string | null>(null);

  const edit = (id: string, patch: Partial<RecommendationRow>) => {
    const base = drafts[id] ?? recommendations.find((r) => r.id === id);
    if (!base) return;
    setDrafts((d) => ({ ...d, [id]: { ...base, ...patch } }));
  };

  const save = (id: string) => {
    const row = drafts[id];
    if (!row) return;
    setError(null);
    startTransition(async () => {
      const result = await updateActionRecommendation(id, {
        priority: row.priority,
        category: row.category,
        actionTitle: row.actionTitle,
        actionDescription: row.actionDescription ?? '',
        whyItMatters: row.whyItMatters ?? '',
        expectedImpact: row.expectedImpact ?? '',
        difficulty: row.difficulty,
        owner: row.owner,
        status: row.status,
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

  const priorityBadge = (p: string) =>
    p === 'high' ? (
      <Badge variant="danger">Hög</Badge>
    ) : p === 'medium' ? (
      <Badge variant="warning">Medel</Badge>
    ) : (
      <Badge variant="muted">Låg</Badge>
    );

  return (
    <div className="space-y-2">
      {error && <p className="rounded-lg bg-danger-bg p-3 text-sm text-danger">{error}</p>}
      {recommendations.length === 0 && (
        <p className="text-sm text-muted">Inga åtgärdsrekommendationer.</p>
      )}
      {recommendations.map((r) => {
        const current = drafts[r.id] ?? r;
        const isOpen = openId === r.id;
        return (
          <div key={r.id} className="rounded-lg border border-line bg-white">
            <button
              type="button"
              className="flex w-full cursor-pointer items-center justify-between gap-3 p-3 text-left"
              onClick={() => setOpenId(isOpen ? null : r.id)}
            >
              <div className="flex items-center gap-2">
                {priorityBadge(current.priority)}
                <span className="text-sm font-medium text-navy">{current.actionTitle}</span>
              </div>
              <Badge variant="outline">
                {ACTION_CATEGORY_LABELS[current.category as keyof typeof ACTION_CATEGORY_LABELS] ??
                  current.category}
              </Badge>
            </button>
            {isOpen && (
              <div className="space-y-3 border-t border-line p-4">
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-muted">Prioritet</label>
                    <Select value={current.priority} onChange={(e) => edit(r.id, { priority: e.target.value })}>
                      {ACTION_PRIORITIES.map((p) => (
                        <option key={p} value={p}>
                          {ACTION_PRIORITY_LABELS[p]}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-muted">Kategori</label>
                    <Select value={current.category} onChange={(e) => edit(r.id, { category: e.target.value })}>
                      {ACTION_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {ACTION_CATEGORY_LABELS[c]}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-muted">Svårighet</label>
                    <Select value={current.difficulty} onChange={(e) => edit(r.id, { difficulty: e.target.value })}>
                      {ACTION_DIFFICULTIES.map((d) => (
                        <option key={d} value={d}>
                          {ACTION_DIFFICULTY_LABELS[d]}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-muted">Ansvarig</label>
                    <Select value={current.owner} onChange={(e) => edit(r.id, { owner: e.target.value })}>
                      {ACTION_OWNERS.map((o) => (
                        <option key={o} value={o}>
                          {ACTION_OWNER_LABELS[o]}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-muted">Status</label>
                    <Select value={current.status} onChange={(e) => edit(r.id, { status: e.target.value })}>
                      {ACTION_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s === 'not_started' ? 'Ej påbörjad' : s === 'in_progress' ? 'Pågår' : 'Klar'}
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted">Titel</label>
                  <Input value={current.actionTitle} onChange={(e) => edit(r.id, { actionTitle: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted">Beskrivning</label>
                  <Textarea
                    rows={2}
                    value={current.actionDescription ?? ''}
                    onChange={(e) => edit(r.id, { actionDescription: e.target.value })}
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-muted">Varför det spelar roll</label>
                    <Textarea
                      rows={2}
                      value={current.whyItMatters ?? ''}
                      onChange={(e) => edit(r.id, { whyItMatters: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-muted">Förväntad effekt</label>
                    <Textarea
                      rows={2}
                      value={current.expectedImpact ?? ''}
                      onChange={(e) => edit(r.id, { expectedImpact: e.target.value })}
                    />
                  </div>
                </div>
                <Button size="sm" variant="accent" disabled={isPending || !drafts[r.id]} onClick={() => save(r.id)}>
                  Spara åtgärd
                </Button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
