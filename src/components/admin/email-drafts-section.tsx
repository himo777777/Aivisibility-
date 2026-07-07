'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  approveEmailDraft,
  cancelEmailDraft,
  markEmailAsSent,
  updateEmailDraft,
} from '@/lib/actions/emails';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { EmailStatusBadge } from '@/components/admin/badges';
import { EMAIL_TYPE_LABELS, type EmailType } from '@/lib/constants';
import { formatDateTime } from '@/lib/utils';

type EmailDraft = {
  id: string;
  emailType: string;
  subject: string;
  body: string;
  status: string;
  createdAt: string;
  approvedAt: string | null;
  sentAt: string | null;
};

export function EmailDraftsSection({ drafts }: { drafts: EmailDraft[] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [openId, setOpenId] = useState<string | null>(null);
  const [edited, setEdited] = useState<Record<string, { subject: string; body: string }>>({});
  const [error, setError] = useState<string | null>(null);

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) => {
    setError(null);
    startTransition(async () => {
      const result = await fn();
      if (!result.ok) setError(result.error ?? 'Något gick fel.');
      router.refresh();
    });
  };

  const save = (draft: EmailDraft) => {
    const changes = edited[draft.id];
    if (!changes) return;
    run(() =>
      updateEmailDraft(draft.id, {
        emailType: draft.emailType,
        subject: changes.subject,
        body: changes.body,
      })
    );
    setEdited((e) => {
      const next = { ...e };
      delete next[draft.id];
      return next;
    });
  };

  if (drafts.length === 0) {
    return (
      <p className="text-sm text-muted">
        Inga mailutkast ännu. Generera via snabbåtgärderna – inga mail skickas automatiskt.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <p className="rounded-lg bg-amber-bg p-3 text-xs text-amber">
        Mail skickas aldrig automatiskt. Godkänn utkastet, skicka det från din egen mailklient och
        markera det sedan som skickat.
      </p>
      {error && <p className="rounded-lg bg-danger-bg p-3 text-sm text-danger">{error}</p>}
      {drafts.map((d) => {
        const isOpen = openId === d.id;
        const current = edited[d.id] ?? { subject: d.subject, body: d.body };
        const dirty = !!edited[d.id];
        return (
          <div key={d.id} className="rounded-lg border border-line bg-white">
            <button
              type="button"
              className="flex w-full cursor-pointer items-center justify-between gap-3 p-3 text-left"
              onClick={() => setOpenId(isOpen ? null : d.id)}
            >
              <div>
                <p className="text-sm font-medium text-navy">{d.subject}</p>
                <p className="mt-0.5 text-xs text-muted">
                  {EMAIL_TYPE_LABELS[d.emailType as EmailType] ?? d.emailType} ·{' '}
                  {formatDateTime(d.createdAt)}
                  {d.sentAt ? ` · Skickad ${formatDateTime(d.sentAt)}` : ''}
                </p>
              </div>
              <EmailStatusBadge status={d.status} />
            </button>
            {isOpen && (
              <div className="space-y-3 border-t border-line p-4">
                <Input
                  value={current.subject}
                  disabled={d.status === 'sent'}
                  onChange={(e) => setEdited((prev) => ({ ...prev, [d.id]: { ...current, subject: e.target.value } }))}
                />
                <Textarea
                  rows={14}
                  value={current.body}
                  disabled={d.status === 'sent'}
                  onChange={(e) => setEdited((prev) => ({ ...prev, [d.id]: { ...current, body: e.target.value } }))}
                  className="font-mono text-xs"
                />
                <div className="flex flex-wrap gap-2">
                  {dirty && d.status !== 'sent' && (
                    <Button size="sm" variant="accent" disabled={isPending} onClick={() => save(d)}>
                      Spara ändringar
                    </Button>
                  )}
                  {d.status === 'draft' && !dirty && (
                    <Button size="sm" disabled={isPending} onClick={() => run(() => approveEmailDraft(d.id))}>
                      Godkänn utkast
                    </Button>
                  )}
                  {d.status === 'approved' && (
                    <Button size="sm" variant="accent" disabled={isPending} onClick={() => run(() => markEmailAsSent(d.id))}>
                      Markera som skickat
                    </Button>
                  )}
                  {d.status !== 'sent' && d.status !== 'cancelled' && (
                    <Button size="sm" variant="ghost" className="text-danger" disabled={isPending} onClick={() => run(() => cancelEmailDraft(d.id))}>
                      Avbryt utkast
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => navigator.clipboard.writeText(`${current.subject}\n\n${current.body}`)}
                  >
                    Kopiera mail
                  </Button>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
