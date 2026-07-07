'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import { assertAdmin } from '@/lib/auth';
import { QA_CHECKLIST_ITEMS, qaChecklistComplete } from '@/lib/guardrails';
import type { ActionResult } from './types';

/**
 * Updates the QA checklist for a report. approvedAt is stamped when
 * approvedByAdmin flips to true and the whole checklist is complete.
 */
export async function updateQaChecklist(
  reportId: string,
  values: Record<string, boolean>
): Promise<ActionResult> {
  await assertAdmin();

  const report = await prisma.report.findUnique({
    where: { id: reportId },
    include: { qaChecklist: true },
  });
  if (!report) return { ok: false, error: 'Rapporten hittades inte.' };

  const data: Record<string, boolean | Date | null> = {};
  for (const item of QA_CHECKLIST_ITEMS) {
    if (typeof values[item] === 'boolean') data[item] = values[item];
  }

  const merged = { ...(report.qaChecklist ?? {}), ...data } as Record<string, boolean>;
  data.approvedAt = qaChecklistComplete(merged) ? new Date() : null;

  await prisma.qAChecklist.upsert({
    where: { reportId },
    create: { reportId, ...data },
    update: data,
  });

  revalidatePath(`/admin/businesses/${report.businessId}`);
  return { ok: true };
}
