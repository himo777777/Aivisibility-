'use client';

import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { updatePromptTest, deletePromptTest, addPromptTest } from '@/lib/actions/prompt-tests';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { AI_SYSTEMS, CUSTOMER_MENTIONED_LABELS } from '@/lib/constants';

export type PromptTestRow = {
  id: string;
  question: string;
  aiSystem: string;
  customerMentioned: string;
  customerPosition: string | null;
  competitorsMentioned: string | null;
  answerSummary: string | null;
  sourcesOrSignals: string | null;
  rawAnswer: string | null;
  notes: string | null;
};

type Draft = Record<string, PromptTestRow>;

export function PromptTestEditor({
  businessId,
  tests,
}: {
  businessId: string;
  tests: PromptTestRow[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [drafts, setDrafts] = useState<Draft>({});
  const [openId, setOpenId] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>('');
  const [systemFilter, setSystemFilter] = useState<string>('');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [rowErrors, setRowErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [newQuestion, setNewQuestion] = useState('');

  const rows = useMemo(
    () =>
      tests.map((t) => drafts[t.id] ?? t).filter((t) => {
        if (filter && t.customerMentioned !== filter) return false;
        if (systemFilter && t.aiSystem !== systemFilter) return false;
        if (search && !t.question.toLowerCase().includes(search.toLowerCase())) return false;
        return true;
      }),
    [tests, drafts, filter, systemFilter, search]
  );

  const counts = useMemo(() => {
    const all = tests.map((t) => drafts[t.id] ?? t);
    const tested = all.filter((t) => t.customerMentioned !== 'not_tested');
    return {
      total: all.length,
      tested: tested.length,
      untested: all.length - tested.length,
      customerMentions: all.filter((t) => t.customerMentioned === 'yes' || t.customerMentioned === 'partial').length,
      competitorMentions: all.filter((t) => (t.competitorsMentioned ?? '').trim().length > 0).length,
    };
  }, [tests, drafts]);

  const edit = (id: string, patch: Partial<PromptTestRow>) => {
    const base = drafts[id] ?? tests.find((t) => t.id === id);
    if (!base) return;
    setDrafts((d) => ({ ...d, [id]: { ...base, ...patch } }));
  };

  const dirtyIds = Object.keys(drafts);

  const saveAll = () => {
    setMessage(null);
    setRowErrors({});
    startTransition(async () => {
      const errors: Record<string, string> = {};
      for (const id of dirtyIds) {
        const row = drafts[id];
        const result = await updatePromptTest(id, {
          question: row.question,
          aiSystem: row.aiSystem,
          rawAnswer: row.rawAnswer ?? '',
          customerMentioned: row.customerMentioned,
          customerPosition: row.customerPosition ?? '',
          competitorsMentioned: row.competitorsMentioned ?? '',
          answerSummary: row.answerSummary ?? '',
          sourcesOrSignals: row.sourcesOrSignals ?? '',
          notes: row.notes ?? '',
        });
        if (!result.ok) errors[id] = result.error ?? 'Kunde inte spara.';
      }
      setRowErrors(errors);
      const failed = Object.keys(errors).length;
      if (failed === 0) {
        setDrafts({});
        setMessage(`${dirtyIds.length} rader sparade.`);
      } else {
        // Keep failed rows dirty so nothing is silently lost
        setDrafts((d) => {
          const next: Draft = {};
          for (const id of Object.keys(errors)) next[id] = d[id];
          return next;
        });
        setMessage(`${dirtyIds.length - failed} sparade, ${failed} rader blockerades av valideringen.`);
      }
      router.refresh();
    });
  };

  const remove = (id: string) => {
    if (!window.confirm('Ta bort testfrågan?')) return;
    startTransition(async () => {
      await deletePromptTest(id);
      router.refresh();
    });
  };

  const addQuestion = () => {
    if (newQuestion.trim().length < 5) return;
    startTransition(async () => {
      const result = await addPromptTest(businessId, newQuestion);
      if (result.ok) setNewQuestion('');
      router.refresh();
    });
  };

  const copySelected = async () => {
    const chosen = tests.filter((t) => selected.has(t.id)).map((t) => (drafts[t.id] ?? t).question);
    if (chosen.length === 0) return;
    await navigator.clipboard.writeText(chosen.join('\n'));
    setMessage(`${chosen.length} valda frågor kopierade.`);
  };

  const toggleSelected = (id: string) => {
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const mentionBadge = (value: string) => {
    const label = CUSTOMER_MENTIONED_LABELS[value as keyof typeof CUSTOMER_MENTIONED_LABELS] ?? value;
    if (value === 'yes') return <Badge variant="accent">{label}</Badge>;
    if (value === 'no') return <Badge variant="danger">{label}</Badge>;
    if (value === 'partial') return <Badge variant="warning">{label}</Badge>;
    return <Badge variant="muted">{label}</Badge>;
  };

  return (
    <div className="space-y-4">
      {/* Counters */}
      <div className="flex flex-wrap gap-2 text-xs">
        <Badge variant="outline">Totalt: {counts.total}</Badge>
        <Badge variant="accent">Testade: {counts.tested}</Badge>
        <Badge variant="muted">Otestade: {counts.untested}</Badge>
        <Badge variant="default">Kundomnämnanden: {counts.customerMentions}</Badge>
        <Badge variant="warning">Konkurrentomnämnanden: {counts.competitorMentions}</Badge>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <Select className="h-9 w-auto min-w-32 text-xs" value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="">Alla resultat</option>
          <option value="not_tested">Ej testade</option>
          <option value="yes">Ja</option>
          <option value="no">Nej</option>
          <option value="partial">Delvis</option>
        </Select>
        <Select className="h-9 w-auto min-w-32 text-xs" value={systemFilter} onChange={(e) => setSystemFilter(e.target.value)}>
          <option value="">Alla AI-system</option>
          {AI_SYSTEMS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </Select>
        <Input
          className="h-9 w-56 text-xs"
          placeholder="Sök fråga…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {selected.size > 0 && (
          <Button variant="outline" size="sm" onClick={copySelected}>
            Kopiera valda ({selected.size})
          </Button>
        )}
        {dirtyIds.length > 0 && (
          <Button variant="accent" size="sm" disabled={isPending} onClick={saveAll}>
            {isPending ? 'Sparar…' : `Spara alla ändringar (${dirtyIds.length})`}
          </Button>
        )}
      </div>

      {message && <p className="rounded-lg bg-section p-3 text-sm text-navy">{message}</p>}

      {/* Add single question */}
      <div className="flex items-center gap-2">
        <Input
          className="h-9 flex-1 text-xs"
          placeholder="Lägg till egen testfråga…"
          value={newQuestion}
          onChange={(e) => setNewQuestion(e.target.value)}
        />
        <Button variant="outline" size="sm" disabled={isPending || newQuestion.trim().length < 5} onClick={addQuestion}>
          Lägg till fråga
        </Button>
      </div>

      {/* Rows */}
      <div className="space-y-2">
        {rows.length === 0 && (
          <p className="rounded-lg border border-dashed border-line p-6 text-center text-sm text-muted">
            Inga testfrågor matchar. Generera frågor via snabbåtgärderna ovan.
          </p>
        )}
        {rows.map((row) => {
          const isOpen = openId === row.id;
          const dirty = !!drafts[row.id];
          const error = rowErrors[row.id];
          return (
            <div
              key={row.id}
              className={`rounded-lg border ${error ? 'border-danger' : dirty ? 'border-amber' : 'border-line'} bg-white`}
            >
              <div className="flex items-start gap-3 p-3">
                <input
                  type="checkbox"
                  className="mt-1 h-4 w-4 accent-[#1a9e6e]"
                  checked={selected.has(row.id)}
                  onChange={() => toggleSelected(row.id)}
                />
                <button
                  type="button"
                  className="flex-1 cursor-pointer text-left"
                  onClick={() => setOpenId(isOpen ? null : row.id)}
                >
                  <p className="text-sm font-medium text-navy">{row.question}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    {mentionBadge(row.customerMentioned)}
                    <Badge variant="outline">{row.aiSystem}</Badge>
                    {row.rawAnswer && row.rawAnswer.trim().length > 0 && (
                      <Badge variant="muted">Rått svar finns</Badge>
                    )}
                    {dirty && <Badge variant="warning">Osparad</Badge>}
                  </div>
                </button>
                <Button
                  variant="ghost"
                  size="sm"
                  data-testid="pt-edit"
                  onClick={() => setOpenId(isOpen ? null : row.id)}
                >
                  {isOpen ? 'Stäng' : 'Redigera'}
                </Button>
              </div>

              {error && <p className="border-t border-danger bg-danger-bg px-4 py-2 text-xs text-danger">{error}</p>}

              {isOpen && (
                <div className="space-y-4 border-t border-line p-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5 sm:col-span-2">
                      <label className="text-xs font-medium text-muted">Fråga</label>
                      <Input value={row.question} onChange={(e) => edit(row.id, { question: e.target.value })} />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-muted">AI-system</label>
                      <Select value={row.aiSystem} onChange={(e) => edit(row.id, { aiSystem: e.target.value })}>
                        {AI_SYSTEMS.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-muted">Kunden nämnd?</label>
                      <Select
                        value={row.customerMentioned}
                        onChange={(e) => edit(row.id, { customerMentioned: e.target.value })}
                      >
                        <option value="not_tested">Ej testad</option>
                        <option value="yes">Ja</option>
                        <option value="no">Nej</option>
                        <option value="partial">Delvis</option>
                      </Select>
                      <p className="text-[11px] text-muted">
                        Ja/Nej/Delvis kräver att rått AI-svar är ifyllt.
                      </p>
                    </div>
                    <div className="space-y-1.5 sm:col-span-2">
                      <label className="text-xs font-medium text-muted">Rått AI-svar (klistra in hela svaret)</label>
                      <Textarea
                        rows={5}
                        value={row.rawAnswer ?? ''}
                        onChange={(e) => edit(row.id, { rawAnswer: e.target.value })}
                        placeholder="Klistra in det fullständiga svaret från AI-systemet här…"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-muted">Kundens position i svaret</label>
                      <Input
                        value={row.customerPosition ?? ''}
                        onChange={(e) => edit(row.id, { customerPosition: e.target.value })}
                        placeholder="Ex. 2 av 5 rekommenderade"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-muted">Konkurrenter som nämndes</label>
                      <Input
                        value={row.competitorsMentioned ?? ''}
                        onChange={(e) => edit(row.id, { competitorsMentioned: e.target.value })}
                        placeholder="Kommaseparerad lista"
                      />
                    </div>
                    <div className="space-y-1.5 sm:col-span-2">
                      <label className="text-xs font-medium text-muted">Sammanfattning av svaret</label>
                      <Textarea
                        rows={2}
                        value={row.answerSummary ?? ''}
                        onChange={(e) => edit(row.id, { answerSummary: e.target.value })}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-muted">Källor/signaler i svaret</label>
                      <Input
                        value={row.sourcesOrSignals ?? ''}
                        onChange={(e) => edit(row.id, { sourcesOrSignals: e.target.value })}
                        placeholder="Ex. Google-recensioner, katalog"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-muted">Noteringar</label>
                      <Input value={row.notes ?? ''} onChange={(e) => edit(row.id, { notes: e.target.value })} />
                    </div>
                  </div>
                  <div className="flex justify-between">
                    <Button variant="ghost" size="sm" className="text-danger" onClick={() => remove(row.id)}>
                      Ta bort
                    </Button>
                    <Button variant="accent" size="sm" disabled={isPending || !dirty} onClick={saveAll}>
                      Spara ändringar
                    </Button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
