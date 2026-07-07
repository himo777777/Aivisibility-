'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import { assertAdmin } from '@/lib/auth';
import { competitorSchema } from '@/lib/zod-schemas';
import type { ActionResult } from './types';

export async function addCompetitor(
  businessId: string,
  input: Record<string, unknown>
): Promise<ActionResult> {
  await assertAdmin();

  const parsed = competitorSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Ogiltiga fält.' };
  }

  await prisma.competitor.create({
    data: {
      businessId,
      competitorName: parsed.data.competitorName,
      competitorWebsite: parsed.data.competitorWebsite ?? null,
      competitorCity: parsed.data.competitorCity || null,
      notes: parsed.data.notes || null,
    },
  });

  revalidatePath(`/admin/businesses/${businessId}`);
  return { ok: true };
}

export async function deleteCompetitor(competitorId: string): Promise<ActionResult> {
  await assertAdmin();
  const competitor = await prisma.competitor.findUnique({
    where: { id: competitorId },
    select: { businessId: true },
  });
  if (!competitor) return { ok: false, error: 'Konkurrenten hittades inte.' };
  await prisma.competitor.delete({ where: { id: competitorId } });
  revalidatePath(`/admin/businesses/${competitor.businessId}`);
  return { ok: true };
}
