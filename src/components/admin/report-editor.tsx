'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { updateReport, setReportStatus } from '@/lib/actions/reports';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

export type ReportFields = {
  id: string;
  reportTitle: string;
  executiveSummary: string | null;
  visibilityScore: number;
  totalQuestionsTested: number;
  customerMentionsCount: number;
  competitorMentionsCount: number;
  strongestCompetitor: string | null;
  keyFindings: string | null;
  missingSignals: string | null;
  recommendedActionsText: string | null;
  thirtyDayPlan: string | null;
  methodologyNote: string | null;
  limitationNote: string | null;
  disclaimer: string | null;
  reportStatus: string;
};

export function ReportEditor({ report }: { report: ReportFields }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<{ kind: 'error' | 'ok' | 'warning'; text: string } | null>(null);

  const submit = (formData: FormData) => {
    setMessage(null);
    startTransition(async () => {
      const input: Record<string, unknown> = {};
      for (const [key, value] of formData.entries()) {
        if (typeof value === 'string') input[key] = value;
      }
      const result = await updateReport(report.id, input);
      if (!result.ok) setMessage({ kind: 'error', text: result.error ?? 'Kunde inte spara.' });
      else if (result.warning) setMessage({ kind: 'warning', text: result.warning });
      else setMessage({ kind: 'ok', text: 'Rapporten sparad.' });
      router.refresh();
    });
  };

  const changeStatus = (status: string) => {
    setMessage(null);
    startTransition(async () => {
      const result = await setReportStatus(report.id, status);
      if (!result.ok) setMessage({ kind: 'error', text: result.error ?? 'Kunde inte ändra status.' });
      else setMessage({ kind: 'ok', text: 'Status uppdaterad.' });
      router.refresh();
    });
  };

  return (
    <form action={submit} className="space-y-5">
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

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5 sm:col-span-2">
          <Label>Rapporttitel</Label>
          <Input name="reportTitle" defaultValue={report.reportTitle} required />
        </div>
        <div className="space-y-1.5">
          <Label>Synlighetspoäng (0–100)</Label>
          <Input name="visibilityScore" type="number" min={0} max={100} defaultValue={report.visibilityScore} />
        </div>
        <div className="space-y-1.5">
          <Label>Antal testade frågor</Label>
          <Input name="totalQuestionsTested" type="number" min={0} defaultValue={report.totalQuestionsTested} />
        </div>
        <div className="space-y-1.5">
          <Label>Kundomnämnanden</Label>
          <Input name="customerMentionsCount" type="number" min={0} defaultValue={report.customerMentionsCount} />
        </div>
        <div className="space-y-1.5">
          <Label>Konkurrentomnämnanden</Label>
          <Input name="competitorMentionsCount" type="number" min={0} defaultValue={report.competitorMentionsCount} />
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label>Starkaste konkurrent</Label>
          <Input name="strongestCompetitor" defaultValue={report.strongestCompetitor ?? ''} />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label>Sammanfattning</Label>
        <Textarea name="executiveSummary" rows={5} defaultValue={report.executiveSummary ?? ''} />
      </div>
      <div className="space-y-1.5">
        <Label>Viktigaste fynd (ett per rad)</Label>
        <Textarea name="keyFindings" rows={7} defaultValue={report.keyFindings ?? ''} />
      </div>
      <div className="space-y-1.5">
        <Label>Största digitala luckor (en per rad)</Label>
        <Textarea name="missingSignals" rows={6} defaultValue={report.missingSignals ?? ''} />
      </div>
      <div className="space-y-1.5">
        <Label>Prioriterade åtgärder (text)</Label>
        <Textarea name="recommendedActionsText" rows={10} defaultValue={report.recommendedActionsText ?? ''} />
      </div>
      <div className="space-y-1.5">
        <Label>30 dagars handlingsplan</Label>
        <Textarea name="thirtyDayPlan" rows={5} defaultValue={report.thirtyDayPlan ?? ''} />
      </div>
      <div className="space-y-1.5">
        <Label>Metodnotering</Label>
        <Textarea name="methodologyNote" rows={3} defaultValue={report.methodologyNote ?? ''} />
      </div>
      <div className="space-y-1.5">
        <Label>Begränsningar</Label>
        <Textarea name="limitationNote" rows={3} defaultValue={report.limitationNote ?? ''} />
      </div>
      <div className="space-y-1.5">
        <Label>Disclaimer</Label>
        <Textarea name="disclaimer" rows={3} defaultValue={report.disclaimer ?? ''} />
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4">
        <Button type="submit" variant="accent" disabled={isPending}>
          {isPending ? 'Sparar…' : 'Spara rapport'}
        </Button>
        {report.reportStatus === 'draft' && (
          <Button type="button" variant="outline" disabled={isPending} onClick={() => changeStatus('qa_needed')}>
            Skicka till QA
          </Button>
        )}
        {(report.reportStatus === 'draft' || report.reportStatus === 'qa_needed') && (
          <Button type="button" variant="outline" disabled={isPending} onClick={() => changeStatus('approved')}>
            Godkänn rapport
          </Button>
        )}
        {report.reportStatus === 'approved' && (
          <Button type="button" variant="outline" disabled={isPending} onClick={() => changeStatus('delivered')}>
            Markera som levererad
          </Button>
        )}
      </div>
      <p className="text-xs text-muted">
        Godkännande kräver att hela QA-checklistan är ifylld. Rapporten kan inte innehålla
        garantiformuleringar om ranking, trafik, leads eller försäljning.
      </p>
    </form>
  );
}
