'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { setPaymentStatus, setWorkflowStatus } from '@/lib/actions/workflow';
import { generateQuestions } from '@/lib/actions/prompt-tests';
import { generateReportDraft } from '@/lib/actions/reports';
import { generateEmailDraft } from '@/lib/actions/emails';
import { createFixPackProposal } from '@/lib/actions/fixpack';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { EMAIL_TYPE_LABELS, QUESTION_COUNTS } from '@/lib/constants';

type Props = {
  businessId: string;
  packageType: string;
  paymentStatus: string;
  hasQuestions: boolean;
  questions: string[];
};

export function QuickActions({ businessId, paymentStatus, hasQuestions, questions }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<{ kind: 'error' | 'ok' | 'warning'; text: string } | null>(null);
  const [emailType, setEmailType] = useState('outreach');
  const [customCount, setCustomCount] = useState('10');

  const run = (fn: () => Promise<{ ok: boolean; error?: string; warning?: string }>) => {
    setMessage(null);
    startTransition(async () => {
      const result = await fn();
      if (!result.ok) setMessage({ kind: 'error', text: result.error ?? 'Något gick fel.' });
      else if (result.warning) setMessage({ kind: 'warning', text: result.warning });
      else setMessage({ kind: 'ok', text: 'Klart.' });
      router.refresh();
    });
  };

  const moveTo = (status: string) => {
    setMessage(null);
    startTransition(async () => {
      let result = await setWorkflowStatus(businessId, status);
      if (!result.ok && result.error?.includes('override')) {
        if (window.confirm(`${result.error}\n\nVill du fortsätta ändå?`)) {
          result = await setWorkflowStatus(businessId, status, { override: true });
        }
      }
      if (!result.ok) setMessage({ kind: 'error', text: result.error ?? 'Något gick fel.' });
      router.refresh();
    });
  };

  const generate = (count: number) => {
    setMessage(null);
    startTransition(async () => {
      let mode: 'append' | 'replace' = 'append';
      if (hasQuestions) {
        // Spec: ask append or replace when questions already exist (default append)
        mode = window.confirm(
          'Det finns redan frågor. OK = lägg till nya (append), Avbryt = ersätt otestade frågor (replace).'
        )
          ? 'append'
          : 'replace';
      }
      const result = await generateQuestions({ businessId, count, mode });
      if (!result.ok) setMessage({ kind: 'error', text: result.error ?? 'Något gick fel.' });
      else if (result.warning) setMessage({ kind: 'warning', text: result.warning });
      else
        setMessage({
          kind: 'ok',
          text: `${count} planerade testfrågor skapade. Resultat måste fyllas i manuellt efter faktisk testning.`,
        });
      router.refresh();
    });
  };

  const copyQuestions = async () => {
    if (questions.length === 0) {
      setMessage({ kind: 'error', text: 'Inga frågor att kopiera.' });
      return;
    }
    await navigator.clipboard.writeText(questions.join('\n'));
    setMessage({ kind: 'ok', text: `${questions.length} frågor kopierade till urklipp.` });
  };

  const exportCsv = () => {
    if (questions.length === 0) {
      setMessage({ kind: 'error', text: 'Inga frågor att exportera.' });
      return;
    }
    const csv = ['question', ...questions.map((q) => `"${q.replace(/"/g, '""')}"`)].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'testfragor.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {message && (
        <p
          className={
            message.kind === 'error'
              ? 'rounded-lg bg-danger-bg p-3 text-sm text-danger'
              : message.kind === 'warning'
                ? 'rounded-lg bg-amber-bg p-3 text-sm text-amber'
                : 'rounded-lg bg-accent/10 p-3 text-sm text-accent-dark'
          }
        >
          {message.text}
        </p>
      )}

      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">Status</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {paymentStatus !== 'paid' && (
            <Button size="sm" variant="accent" disabled={isPending} onClick={() => run(() => setPaymentStatus(businessId, 'paid'))}>
              Markera som betald
            </Button>
          )}
          <Button size="sm" variant="outline" disabled={isPending} onClick={() => moveTo('intake_complete')}>
            Underlag komplett
          </Button>
          <Button size="sm" variant="outline" disabled={isPending} onClick={() => moveTo('in_production')}>
            Starta produktion
          </Button>
          <Button size="sm" variant="outline" disabled={isPending} onClick={() => moveTo('qa_review')}>
            Till QA-granskning
          </Button>
          <Button size="sm" variant="outline" disabled={isPending} onClick={() => moveTo('delivered')}>
            Markera som levererad
          </Button>
          <Button size="sm" variant="ghost" disabled={isPending} onClick={() => moveTo('closed')}>
            Avsluta ärende
          </Button>
        </div>
      </div>

      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">Testfrågor</p>
        <p className="mt-1 text-xs text-amber">
          Detta skapar endast planerade testfrågor. Resultat måste fyllas i manuellt efter faktisk
          testning.
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <Button size="sm" disabled={isPending} onClick={() => generate(5)}>
            Generera 5 preview-frågor
          </Button>
          <Button size="sm" disabled={isPending} onClick={() => generate(25)}>
            Generera 25 fullständiga frågor
          </Button>
          <div className="flex items-center gap-1">
            <Select
              className="h-8 w-20 text-xs"
              value={customCount}
              onChange={(e) => setCustomCount(e.target.value)}
            >
              {QUESTION_COUNTS.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </Select>
            <Button size="sm" variant="outline" disabled={isPending} onClick={() => generate(Number(customCount))}>
              Generera valfritt antal
            </Button>
          </div>
          <Button size="sm" variant="outline" onClick={copyQuestions}>
            Kopiera alla frågor
          </Button>
          <Button size="sm" variant="outline" onClick={exportCsv}>
            Exportera CSV
          </Button>
        </div>
      </div>

      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">Produktion</p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <Button size="sm" variant="accent" disabled={isPending} onClick={() => run(() => generateReportDraft(businessId))}>
            Generera rapportutkast
          </Button>
          <div className="flex items-center gap-1">
            <Select className="h-8 w-44 text-xs" value={emailType} onChange={(e) => setEmailType(e.target.value)}>
              {Object.entries(EMAIL_TYPE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
            <Button size="sm" variant="outline" disabled={isPending} onClick={() => run(() => generateEmailDraft(businessId, emailType))}>
              Generera mailutkast
            </Button>
          </div>
          <Button size="sm" variant="outline" disabled={isPending} onClick={() => run(() => createFixPackProposal(businessId))}>
            Skapa Fix Pack-förslag
          </Button>
        </div>
      </div>
    </div>
  );
}
