'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import { assertAdmin, getSession } from '@/lib/auth';
import { fixPackProposalSchema } from '@/lib/zod-schemas';
import type { ActionResult } from './types';

/**
 * Admin: create a Fix Pack proposal draft, pre-filled with the high-priority
 * actions from the latest report.
 */
export async function createFixPackProposal(businessId: string): Promise<ActionResult> {
  await assertAdmin();

  const business = await prisma.business.findUnique({
    where: { id: businessId },
    include: {
      reports: {
        orderBy: { createdAt: 'desc' },
        take: 1,
        include: { actionRecommendations: { where: { priority: 'high' } } },
      },
    },
  });
  if (!business) return { ok: false, error: 'Företaget hittades inte.' };

  const report = business.reports[0];
  const actions = report?.actionRecommendations ?? [];
  const selectedActions = actions.map((a) => a.actionTitle).join('\n');

  const proposalText = `Fix Pack-förslag för ${business.companyName}

Baserat på er AI Visibility Snapshot föreslår vi att vi hjälper er genomföra följande prioriterade åtgärder:

${actions.length > 0 ? actions.map((a, i) => `${i + 1}. ${a.actionTitle} – ${a.actionDescription ?? ''}`).join('\n') : '(Välj åtgärder från rapporten)'}

Omfattning och pris specificeras nedan. Arbetet fokuserar på de digitala signaler som analysen identifierade som förbättringsområden. Vi lämnar inga garantier om ranking, trafik, leads eller försäljning – målet är att stärka de observerade signalerna.`;

  const proposal = await prisma.fixPackProposal.create({
    data: {
      businessId,
      reportId: report?.id ?? null,
      selectedActions,
      estimatedEffort: '',
      proposedPrice: 'Offert',
      proposalText,
      status: 'draft',
    },
  });

  revalidatePath(`/admin/businesses/${businessId}`);
  return { ok: true, id: proposal.id };
}

export async function updateFixPackProposal(
  proposalId: string,
  input: Record<string, unknown>
): Promise<ActionResult> {
  await assertAdmin();

  const parsed = fixPackProposalSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Ogiltiga fält.' };
  }

  const proposal = await prisma.fixPackProposal.findUnique({
    where: { id: proposalId },
    select: { businessId: true },
  });
  if (!proposal) return { ok: false, error: 'Förslaget hittades inte.' };

  await prisma.fixPackProposal.update({
    where: { id: proposalId },
    data: {
      selectedActions: parsed.data.selectedActions || null,
      estimatedEffort: parsed.data.estimatedEffort || null,
      proposedPrice: parsed.data.proposedPrice || null,
      proposalText: parsed.data.proposalText || null,
      status: parsed.data.status,
    },
  });

  revalidatePath(`/admin/businesses/${proposal.businessId}`);
  return { ok: true };
}

/**
 * Customer: request a Fix Pack quote from the delivered report page.
 * Creates an internal draft + note – no email is sent automatically.
 */
export async function requestFixPackQuote(businessId: string): Promise<ActionResult> {
  const session = await getSession();
  if (!session) return { ok: false, error: 'Du måste vara inloggad.' };

  const business = await prisma.business.findUnique({ where: { id: businessId } });
  if (!business) return { ok: false, error: 'Företaget hittades inte.' };

  const isOwner =
    business.userId === session.userId ||
    business.contactEmail.toLowerCase() === session.email.toLowerCase();
  if (!isOwner && session.role !== 'admin') {
    return { ok: false, error: 'Åtkomst nekad.' };
  }

  await prisma.fixPackProposal.create({
    data: {
      businessId,
      proposalText: `Kunden har begärt offert på Fix Pack via kundportalen (${new Date().toLocaleString('sv-SE')}).`,
      proposedPrice: 'Offert',
      status: 'draft',
    },
  });

  revalidatePath(`/admin/businesses/${businessId}`);
  return { ok: true };
}
