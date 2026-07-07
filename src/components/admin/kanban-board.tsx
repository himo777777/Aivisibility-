'use client';

import Link from 'next/link';
import { useTransition, useState } from 'react';
import { setWorkflowStatus } from '@/lib/actions/workflow';
import { WORKFLOW_STATUSES, WORKFLOW_STATUS_LABELS, type WorkflowStatus } from '@/lib/constants';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';

type KanbanBusiness = {
  id: string;
  companyName: string;
  city: string;
  packageType: string;
  paymentStatus: string;
  workflowStatus: string;
  isDemo: boolean;
};

export function KanbanBoard({ businesses }: { businesses: KanbanBusiness[] }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const move = (businessId: string, status: string) => {
    setError(null);
    startTransition(async () => {
      let result = await setWorkflowStatus(businessId, status);
      if (!result.ok && result.error?.includes('override')) {
        if (
          window.confirm(
            `${result.error}\n\nVill du flytta till produktion trots att betalningen inte är registrerad?`
          )
        ) {
          result = await setWorkflowStatus(businessId, status, { override: true });
        }
      }
      if (!result.ok) setError(result.error ?? 'Kunde inte flytta ärendet.');
    });
  };

  return (
    <div className="space-y-3">
      {error && <p className="rounded-lg bg-danger-bg p-3 text-sm text-danger">{error}</p>}
      <div className="flex gap-3 overflow-x-auto pb-4">
        {WORKFLOW_STATUSES.map((status) => {
          const items = businesses.filter((b) => b.workflowStatus === status);
          return (
            <div key={status} className="w-64 shrink-0 rounded-xl bg-white p-3 shadow-sm">
              <div className="flex items-center justify-between px-1">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                  {WORKFLOW_STATUS_LABELS[status as WorkflowStatus]}
                </p>
                <span className="text-xs text-muted">{items.length}</span>
              </div>
              <div className="mt-3 space-y-2">
                {items.map((b) => (
                  <div key={b.id} className="rounded-lg border border-line bg-section/40 p-3">
                    <Link
                      href={`/admin/businesses/${b.id}`}
                      className="text-sm font-medium text-navy hover:underline"
                    >
                      {b.companyName}
                    </Link>
                    <p className="mt-0.5 text-xs text-muted">{b.city}</p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {b.isDemo && <Badge variant="warning">DEMO</Badge>}
                      {b.paymentStatus === 'paid' && <Badge variant="accent">Betald</Badge>}
                    </div>
                    <Select
                      className="mt-2 h-8 text-xs"
                      value={b.workflowStatus}
                      disabled={isPending}
                      onChange={(e) => move(b.id, e.target.value)}
                    >
                      {WORKFLOW_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {WORKFLOW_STATUS_LABELS[s as WorkflowStatus]}
                        </option>
                      ))}
                    </Select>
                  </div>
                ))}
                {items.length === 0 && (
                  <p className="px-1 py-4 text-center text-xs text-muted">Tomt</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
