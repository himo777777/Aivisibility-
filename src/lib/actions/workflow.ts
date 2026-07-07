'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import { assertAdmin } from '@/lib/auth';
import { paymentStatusSchema, workflowStatusSchema } from '@/lib/zod-schemas';
import type { ActionResult } from './types';

/**
 * Moves a business through the production pipeline with status safety:
 *  - full_snapshot may not enter in_production unless paid (or admin override)
 *  - delivered requires an approved (or delivered) report
 */
export async function setWorkflowStatus(
  businessId: string,
  status: string,
  options?: { override?: boolean }
): Promise<ActionResult> {
  await assertAdmin();

  const parsed = workflowStatusSchema.safeParse(status);
  if (!parsed.success) return { ok: false, error: 'Ogiltig workflow-status.' };

  const business = await prisma.business.findUnique({
    where: { id: businessId },
    include: { reports: { select: { id: true, reportStatus: true } } },
  });
  if (!business) return { ok: false, error: 'Företaget hittades inte.' };

  if (
    parsed.data === 'in_production' &&
    business.packageType === 'full_snapshot' &&
    business.paymentStatus !== 'paid' &&
    !options?.override
  ) {
    return {
      ok: false,
      error:
        'Full Snapshot är inte betald ännu. Markera betalningen som mottagen eller bekräfta att du vill starta produktionen ändå (override).',
    };
  }

  if (parsed.data === 'delivered') {
    const approvedReport = business.reports.find(
      (r) => r.reportStatus === 'approved' || r.reportStatus === 'delivered'
    );
    if (!approvedReport) {
      return {
        ok: false,
        error:
          'Kan inte markera som levererad: ingen rapport är QA-godkänd ännu. Slutför QA-checklistan och godkänn rapporten först.',
      };
    }
    await prisma.report.update({
      where: { id: approvedReport.id },
      data: { reportStatus: 'delivered' },
    });
  }

  await prisma.business.update({
    where: { id: businessId },
    data: { workflowStatus: parsed.data },
  });

  revalidatePath(`/admin/businesses/${businessId}`);
  revalidatePath('/admin');
  revalidatePath('/dashboard');
  return { ok: true };
}

export async function setPaymentStatus(businessId: string, status: string): Promise<ActionResult> {
  await assertAdmin();

  const parsed = paymentStatusSchema.safeParse(status);
  if (!parsed.success) return { ok: false, error: 'Ogiltig betalstatus.' };

  const business = await prisma.business.findUnique({ where: { id: businessId } });
  if (!business) return { ok: false, error: 'Företaget hittades inte.' };

  await prisma.business.update({
    where: { id: businessId },
    data: {
      paymentStatus: parsed.data,
      // When manually marked as paid while waiting, advance the pipeline.
      workflowStatus:
        parsed.data === 'paid' && business.workflowStatus === 'waiting_for_payment'
          ? 'paid'
          : business.workflowStatus,
    },
  });

  revalidatePath(`/admin/businesses/${businessId}`);
  revalidatePath('/admin');
  revalidatePath('/dashboard');
  return { ok: true };
}
