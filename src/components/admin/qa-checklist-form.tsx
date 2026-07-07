'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { updateQaChecklist } from '@/lib/actions/qa';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { QA_CHECKLIST_ITEMS, QA_CHECKLIST_LABELS, type QAChecklistItem } from '@/lib/guardrails';
import { formatDateTime } from '@/lib/utils';

type ChecklistValues = Record<QAChecklistItem, boolean>;

export function QaChecklistForm({
  reportId,
  checklist,
  approvedAt,
}: {
  reportId: string;
  checklist: ChecklistValues;
  approvedAt: string | null;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [values, setValues] = useState<ChecklistValues>(checklist);
  const [message, setMessage] = useState<string | null>(null);

  const dirty = QA_CHECKLIST_ITEMS.some((item) => values[item] !== checklist[item]);
  const allChecked = QA_CHECKLIST_ITEMS.every((item) => values[item]);

  const save = () => {
    setMessage(null);
    startTransition(async () => {
      const result = await updateQaChecklist(reportId, values);
      setMessage(result.ok ? 'QA-checklistan sparad.' : (result.error ?? 'Kunde inte spara.'));
      router.refresh();
    });
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        {QA_CHECKLIST_ITEMS.map((item) => (
          <label
            key={item}
            className="flex cursor-pointer items-center gap-3 rounded-lg border border-line p-3 hover:bg-section/50"
          >
            <Checkbox
              checked={values[item]}
              onChange={(e) => setValues((v) => ({ ...v, [item]: e.target.checked }))}
            />
            <span className="text-sm">{QA_CHECKLIST_LABELS[item]}</span>
          </label>
        ))}
      </div>

      {!allChecked && (
        <p className="rounded-lg bg-amber-bg p-3 text-xs text-amber">
          Rapporten kan inte godkännas förrän samtliga punkter är ibockade.
        </p>
      )}
      {approvedAt && (
        <p className="rounded-lg bg-accent/10 p-3 text-xs text-accent-dark">
          QA slutförd {formatDateTime(approvedAt)}.
        </p>
      )}
      {message && <p className="text-xs text-muted">{message}</p>}

      <Button size="sm" disabled={isPending || !dirty} onClick={save}>
        {isPending ? 'Sparar…' : 'Spara QA-checklista'}
      </Button>
    </div>
  );
}
