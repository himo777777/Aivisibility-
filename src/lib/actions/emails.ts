'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import { assertAdmin } from '@/lib/auth';
import { getAiProvider } from '@/lib/ai/provider';
import { findBannedClaims } from '@/lib/guardrails';
import { getAppSettings } from './settings';
import { emailDraftSchema } from '@/lib/zod-schemas';
import { EMAIL_TYPES, FULL_SNAPSHOT_PRICE_SEK } from '@/lib/constants';
import type { ActionResult } from './types';

// ---------------------------------------------------------------------------
// Email draft generation (Flow 11). Drafts are NEVER sent automatically:
// status starts at 'draft', admin must approve, and "sending" is a manual
// mark-as-sent action (no email provider is wired up in the MVP).
// ---------------------------------------------------------------------------

export async function generateEmailDraft(businessId: string, emailType: string): Promise<ActionResult> {
  await assertAdmin();

  if (!(EMAIL_TYPES as readonly string[]).includes(emailType)) {
    return { ok: false, error: 'Ogiltig e-posttyp.' };
  }

  const business = await prisma.business.findUnique({
    where: { id: businessId },
    include: {
      competitors: true,
      promptTests: true,
      reports: { orderBy: { createdAt: 'desc' }, take: 1 },
    },
  });
  if (!business) return { ok: false, error: 'Företaget hittades inte.' };

  const settings = await getAppSettings();
  const report = business.reports[0];

  const completed = business.promptTests.filter(
    (t) => ['yes', 'no', 'partial'].includes(t.customerMentioned) && t.rawAnswer
  );
  const mentions = completed.filter((t) => t.customerMentioned === 'yes' || t.customerMentioned === 'partial');
  const competitorsSeen = [
    ...new Set(
      completed
        .flatMap((t) => (t.competitorsMentioned ?? '').split(/[,;\n]/))
        .map((s) => s.trim())
        .filter((s) => s.length > 1)
    ),
  ]
    .slice(0, 3)
    .join(', ');

  const provider = getAiProvider();
  const draft = await provider.generateEmailDraft(emailType, {
    contactName: business.contactName || 'there',
    companyName: business.companyName,
    industry: business.industry,
    city: business.city,
    service: business.mainServices?.split(/[,;\n]/)[0]?.trim() ?? null,
    senderName: settings.ownerName || settings.companyName,
    emailSignature: settings.emailSignature,
    previewMentions: mentions.length,
    previewTotal: completed.length > 0 ? completed.length : 5,
    competitorsSeen: competitorsSeen || business.competitors.map((c) => c.competitorName).slice(0, 3).join(', '),
    mainGap: 'digitala signaler som recensioner och lokal närvaro',
    visibilityScore: report?.visibilityScore,
    totalQuestionsTested: report?.totalQuestionsTested,
    customerMentionsCount: report?.customerMentionsCount,
    strongestCompetitor: report?.strongestCompetitor ?? undefined,
    findings: report?.keyFindings?.split('\n').filter((f) => f.trim().length > 0),
    paymentLink: settings.paymentLinkFullSnapshot || undefined,
    priceText: `${FULL_SNAPSHOT_PRICE_SEK.toLocaleString('sv-SE')} kr exkl. moms`,
  });

  const created = await prisma.emailDraft.create({
    data: {
      businessId,
      emailType,
      subject: draft.subject,
      body: draft.body,
      status: 'draft',
    },
  });

  revalidatePath(`/admin/businesses/${businessId}`);
  return { ok: true, id: created.id };
}

export async function updateEmailDraft(
  draftId: string,
  input: Record<string, unknown>
): Promise<ActionResult> {
  await assertAdmin();

  const parsed = emailDraftSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Ogiltiga fält.' };
  }

  const draft = await prisma.emailDraft.findUnique({
    where: { id: draftId },
    select: { businessId: true, status: true },
  });
  if (!draft) return { ok: false, error: 'Utkastet hittades inte.' };
  if (draft.status === 'sent') {
    return { ok: false, error: 'Ett skickat mail kan inte redigeras.' };
  }

  await prisma.emailDraft.update({
    where: { id: draftId },
    data: {
      emailType: parsed.data.emailType,
      subject: parsed.data.subject,
      body: parsed.data.body,
      // Editing resets approval – must be re-approved before sending.
      status: 'draft',
      approvedAt: null,
    },
  });

  revalidatePath(`/admin/businesses/${draft.businessId}`);
  return { ok: true };
}

export async function approveEmailDraft(draftId: string): Promise<ActionResult> {
  await assertAdmin();

  const draft = await prisma.emailDraft.findUnique({ where: { id: draftId } });
  if (!draft) return { ok: false, error: 'Utkastet hittades inte.' };
  if (draft.status !== 'draft') {
    return { ok: false, error: 'Endast utkast kan godkännas.' };
  }

  const banned = findBannedClaims(`${draft.subject}\n${draft.body}`);
  if (banned.length > 0) {
    return {
      ok: false,
      error: `Mailet innehåller otillåtna garantiformuleringar (${banned.join(', ')}) och kan inte godkännas.`,
    };
  }

  await prisma.emailDraft.update({
    where: { id: draftId },
    data: { status: 'approved', approvedAt: new Date() },
  });

  revalidatePath(`/admin/businesses/${draft.businessId}`);
  return { ok: true };
}

/**
 * Manual "mark as sent". The admin sends the email from their own client and
 * records it here – the app never sends customer emails automatically.
 */
export async function markEmailAsSent(draftId: string): Promise<ActionResult> {
  await assertAdmin();

  const draft = await prisma.emailDraft.findUnique({ where: { id: draftId } });
  if (!draft) return { ok: false, error: 'Utkastet hittades inte.' };
  if (draft.status !== 'approved') {
    return { ok: false, error: 'Mailet måste godkännas innan det kan markeras som skickat.' };
  }

  await prisma.emailDraft.update({
    where: { id: draftId },
    data: { status: 'sent', sentAt: new Date() },
  });

  revalidatePath(`/admin/businesses/${draft.businessId}`);
  return { ok: true };
}

export async function cancelEmailDraft(draftId: string): Promise<ActionResult> {
  await assertAdmin();

  const draft = await prisma.emailDraft.findUnique({ where: { id: draftId } });
  if (!draft) return { ok: false, error: 'Utkastet hittades inte.' };
  if (draft.status === 'sent') {
    return { ok: false, error: 'Ett skickat mail kan inte avbrytas.' };
  }

  await prisma.emailDraft.update({ where: { id: draftId }, data: { status: 'cancelled' } });
  revalidatePath(`/admin/businesses/${draft.businessId}`);
  return { ok: true };
}
